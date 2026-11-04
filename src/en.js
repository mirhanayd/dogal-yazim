'use strict';

const { allSentences, mean } = require('./text');
const { rule, regexHits, authorTraceRule, concreteDetailRule, bareStatisticRule, shortSentenceRules } = require('./common');

const LIMITS = {
  avgMin: 10, avgMax: 16, avgHardMax: 20, maxSentence: 30, shortSentence: 6,
  commasPerSentence: 1, transitionsPerParagraph: 1, thisStartsPerParagraph: 1,
  canHelpTotal: 2, hedgesPerParagraph: 2, bareRun: 4, traceRatio: 0.25, shortShare: 0.15,
};

// Banned words and phrases (zero tolerance). Each entry: [label, regex].
const BANNED = [
  ['significant(ly)', /\bsignificant(ly)?\b/gi],
  ['crucial', /\bcrucial(ly)?\b/gi],
  ['essential', /\bessential(ly)?\b/gi],
  ['vital', /\bvital(ly)?\b/gi],
  ['pivotal', /\bpivotal\b/gi],
  ['notable / notably', /\bnotabl[ey]\b/gi],
  ['noteworthy', /\bnoteworthy\b/gi],
  ['compelling', /\bcompelling\b/gi],
  ['undeniable', /\bundeniabl[ey]\b/gi],
  ['delve', /\bdelv(e|es|ed|ing)\b/gi],
  ['foster', /\bfoster(s|ed|ing)?\b/gi],
  ['enhance', /\benhanc\w*/gi],
  ['leverage', /\bleverag\w*/gi],
  ['underscore', /\bunderscor\w*/gi],
  ['highlight', /\bhighlight\w*/gi],
  ['navigate', /\bnavigat\w*/gi],
  ['ensure', /\bensur(e|es|ed|ing)\b/gi],
  ['facilitate', /\bfacilitat\w*/gi],
  ['landscape', /\blandscapes?\b/gi],
  ['realm', /\brealms?\b/gi],
  ['tapestry', /\btapestr(y|ies)\b/gi],
  ['mechanisms', /\bmechanisms?\b/gi],
  ['resilience', /\bresilien(ce|t)\b/gi],
  ['inclusivity', /\binclusiv(ity|e)\b/gi],
  ['framework', /\bframeworks?\b/gi],
  ['furthermore', /\bfurthermore\b/gi],
  ['moreover', /\bmoreover\b/gi],
  ['additionally', /\badditionally\b/gi],
  ['in addition', /\bin addition\b/gi],
  ['ultimately', /\bultimately\b/gi],
  ['overall', /\boverall\b/gi],
  ['it is important to note', /\bit is (important|worth|crucial) (to note|noting|to mention)\b/gi],
  ['plays a … role', /\bplays? an? (crucial|important|key|vital|significant|pivotal|central) role\b/gi],
  ['a growing body of', /\ba growing (body|number) of\b/gi],
  ["in today's world", /\bin today['’]s (world|society|landscape|age)\b/gi],
  ['not only … but also', /\bnot only\b[^.]*\bbut also\b/gi],
  ['serves as', /\bserv(e|es|ed|ing) as\b/gi],
  ['this essay examines …', /\bthis (essay|paper|article|report) (examines|explores|discusses|will|aims|seeks)\b/gi],
  ['X is defined as / refers to', /\b(is|are) defined as\b|\brefers? to\b|\bis a broad concept\b/gi],
];

const TRANSITIONS = /^(however|therefore|thus|hence|moreover|furthermore|additionally|in addition|consequently|ultimately|finally|similarly|for example|for instance|in particular|instead|overall|meanwhile|nevertheless|nonetheless|indeed|as a result|in conclusion|in summary|to summarize)\b/i;

// American / British stems. A text using both columns mixes standards.
const SPELLING_PAIRS = [
  ['neighborhood', 'neighbourhood'], ['program\\b', 'programme'], ['center\\b', 'centre'], ['color', 'colour'],
  ['behavior', 'behaviour'], ['favor', 'favour'], ['labor\\b', 'labour'],
  ['organiz', 'organis(e|es|ed|ing|ation)\\b'], ['urbaniz', 'urbanis(e|ed|ing|ation)\\b'],
  ['realiz', 'realis(e|es|ed|ing|ation)\\b'], ['recogniz', 'recognis(e|es|ed|ing)\\b'],
  ['analyz', 'analys(e|es|ed|ing)\\b'], ['prioritiz', 'prioritis(e|es|ed|ing)\\b'],
  ['minimiz', 'minimis(e|es|ed|ing)\\b'], ['emphasiz', 'emphasis(e|es|ed|ing)\\b'], ['utiliz', 'utilis(e|es|ed|ing|ation)\\b'],
];

// Markers that showed up in sentences ZeroGPT did not flag.
const TRACE = [
  /\b(I|I'm|I've|I'd|I'll|me|my|mine|we|we're|we've|we'd|we'll|us|our|ours|you|you're|you've|your)\b/,
  /\b\w+n['’]t\b|\b\w+['’](re|ve|ll|d)\b|\b(it|that|there|here|what|who|let)['’]s\b/i,
  /\b(think|guess|suspect|honestly|frankly|basically|probably|maybe|perhaps|seems?|apparently|actually|really|just|though|anyway|surely|oddly|sadly|luckily|of course|to be fair|admittedly|still)\b/i,
  /^(so|and|but|still|yet|or|then|take|look)\b/i,
  /\?|—|–|\(|\)|:/,
  /\b(same reason|like a|like an|as if|as though|kind of|sort of)\b/i,
];

function check(paragraphs, text) {
  const sentences = allSentences(paragraphs);
  const results = [];
  const lens = sentences.map((s) => s.words);
  const avg = mean(lens);

  results.push(rule('en.ritim.ortalama', 'hata', 'Ortalama cümle uzunluğu 10–16 kelime',
    avg >= LIMITS.avgMin && avg <= LIMITS.avgMax,
    `ortalama ${avg.toFixed(1)} kelime`));

  results.push(rule('en.ritim.uzun', 'hata', '30 kelimeyi geçen cümle yok',
    null, null, sentences.filter((s) => s.words > LIMITS.maxSentence).map((s) => ({ ...s, note: `${s.words} kelime` }))));

  results.push(...shortSentenceRules('en', paragraphs, sentences, LIMITS.shortSentence, LIMITS.shortShare));

  const similarRuns = [];
  for (const p of paragraphs) {
    for (let i = 2; i < p.sentences.length; i++) {
      const [a, b, c] = [p.sentences[i - 2], p.sentences[i - 1], p.sentences[i]];
      if (Math.abs(a.words - b.words) <= 3 && Math.abs(b.words - c.words) <= 3) {
        similarRuns.push({ paragraph: p.index, line: p.line, text: c.text, note: `${a.words}/${b.words}/${c.words} kelime` });
      }
    }
  }
  results.push(rule('en.ritim.tekduze', 'uyari', 'Art arda üç cümle benzer uzunlukta (±3) değil', null, null, similarRuns));

  results.push(rule('en.ritim.which', 'hata', '", which…" yan cümlesi yok', null, null,
    regexHits(sentences, /,\s*which\b/gi)));

  const commas = mean(sentences.map((s) => (s.text.match(/,/g) || []).length));
  results.push(rule('en.ritim.virgul', 'hata', 'Cümle başına ortalama virgül 1\'in altında',
    commas < LIMITS.commasPerSentence, `cümle başına ${commas.toFixed(2)} virgül`));

  results.push(rule('en.ritim.uclu-liste', 'hata', 'Üçlü liste ("A, B, and C") yok', null, null,
    regexHits(sentences, /\b[\w'-]+(?: [\w'-]+){0,2}, [\w'-]+(?: [\w'-]+){0,2},? (?:and|or) [\w'-]+/gi)));

  const bannedHits = [];
  for (const [label, re] of BANNED) {
    for (const h of regexHits(sentences, re)) bannedHits.push({ ...h, note: label });
  }
  results.push(rule('en.kelime.yasakli', 'hata', 'Yasaklı kelime ve kalıp yok', null, null, bannedHits));

  const transitionHits = [];
  const thisHits = [];
  const sameStartHits = [];
  const hedgeHits = [];
  const summaryEndHits = [];
  for (const p of paragraphs) {
    const t = p.sentences.filter((s) => TRANSITIONS.test(s.text));
    if (t.length > LIMITS.transitionsPerParagraph) t.forEach((s) => transitionHits.push({ paragraph: p.index, line: p.line, text: s.text, note: `paragrafta ${t.length} geçiş` }));
    const th = p.sentences.filter((s) => /^this\b/i.test(s.text));
    if (th.length > LIMITS.thisStartsPerParagraph) th.forEach((s) => thisHits.push({ paragraph: p.index, line: p.line, text: s.text, note: `paragrafta ${th.length} "This"` }));
    for (let i = 1; i < p.sentences.length; i++) {
      const w1 = p.sentences[i - 1].text.split(/\s+/)[0].toLowerCase().replace(/[^\p{L}]/gu, '');
      const w2 = p.sentences[i].text.split(/\s+/)[0].toLowerCase().replace(/[^\p{L}]/gu, '');
      if (w1 && w1 === w2) sameStartHits.push({ paragraph: p.index, line: p.line, text: p.sentences[i].text, note: `iki cümle "${w2}" ile başlıyor` });
    }
    const hedges = (p.text.match(/\b(may|might|could|can)\b/gi) || []).length;
    if (hedges > LIMITS.hedgesPerParagraph) hedgeHits.push({ paragraph: p.index, line: p.line, text: p.sentences[0].text, note: `${hedges} çekince (may/might/could/can)` });
    const last = p.sentences[p.sentences.length - 1];
    if (p.sentences.length > 2 && /^(this (highlights|shows|demonstrates|means|suggests|underscores)|therefore|thus|overall|in conclusion|in summary)\b/i.test(last.text)) {
      summaryEndHits.push({ paragraph: p.index, line: p.line, text: last.text, note: 'özet cümleyle bitiyor' });
    }
  }
  results.push(rule('en.paragraf.gecis', 'hata', 'Paragraf başına en fazla bir geçiş ifadesi', null, null, transitionHits));
  results.push(rule('en.paragraf.this', 'hata', '"This" ile başlayan cümle paragraf başına en fazla bir', null, null, thisHits));
  results.push(rule('en.paragraf.ayni-baslangic', 'hata', 'Aynı kelimeyle başlayan ardışık cümle yok', null, null, sameStartHits));

  const canHelp = regexHits(sentences, /\bcan (help|be used)\b/gi);
  results.push(rule('en.paragraf.kalip-fiil', 'hata', '"can help / can be used" en fazla iki kez',
    canHelp.length <= LIMITS.canHelpTotal, `${canHelp.length} kez`, canHelp.length > LIMITS.canHelpTotal ? canHelp : []));

  results.push(rule('en.paragraf.ozet-bitis', 'uyari', 'Paragraf özet cümleyle bitmiyor', null, null, summaryEndHits));
  results.push(rule('en.ses.cekince', 'uyari', 'Paragraf başına en fazla iki çekince', null, null, hedgeHits));

  const counts = paragraphs.map((p) => p.sentences.length);
  const sameCount = [];
  for (let i = 1; i < counts.length; i++) {
    if (counts[i] === counts[i - 1] && counts[i] > 1) sameCount.push({ paragraph: paragraphs[i].index, line: paragraphs[i].line, text: paragraphs[i].sentences[0].text, note: `önceki paragrafla aynı: ${counts[i]} cümle` });
  }
  results.push(rule('en.paragraf.uzunluk', 'uyari', 'Art arda iki paragraf aynı cümle sayısında değil', null, null, sameCount));

  results.push(authorTraceRule('en.yazar-izi', paragraphs, TRACE, LIMITS.bareRun, LIMITS.traceRatio));
  results.push(bareStatisticRule('en.yazar-izi.istatistik', paragraphs, TRACE));
  results.push(concreteDetailRule('en.ses.somut', paragraphs));

  const us = [];
  const uk = [];
  const lower = text.toLowerCase();
  for (const [u, b] of SPELLING_PAIRS) {
    if (new RegExp(`\\b${u}`).test(lower)) us.push(u);
    if (new RegExp(`\\b${b}`).test(lower)) uk.push(b);
  }
  results.push(rule('en.yazim.tutarlilik', 'uyari', 'Tek yazım standardı (Amerikan ya da İngiliz)',
    !(us.length && uk.length), us.length && uk.length ? `Amerikan: ${us.slice(0, 3).join(', ')} / İngiliz: ${uk.slice(0, 3).join(', ')}` : ''));

  return results;
}

module.exports = { check, LIMITS };
