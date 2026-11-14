'use strict';

// Helpers shared by the English and Turkish rule sets.

/**
 * Build a rule result.
 * ok: explicit pass/fail (null = derive from hits).
 * severity: 'hata' (fails the check) or 'uyari' (warning only).
 */
function rule(id, severity, title, ok, detail, hits = []) {
  hits.sort((a, b) => (a.paragraph || 0) - (b.paragraph || 0));
  const pass = ok === null || ok === undefined ? hits.length === 0 : ok;
  return { id, severity, title, ok: pass, detail: detail || (hits.length ? `${hits.length} yer` : ''), hits: pass && ok !== null && ok !== undefined ? [] : hits };
}

/** Every regex match inside every sentence, as hits. */
function regexHits(sentences, re) {
  const hits = [];
  for (const s of sentences) {
    const r = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
    let m;
    while ((m = r.exec(s.text)) !== null) {
      hits.push({ paragraph: s.paragraph, line: s.line, text: s.text, note: m[0] });
      if (m[0] === '') r.lastIndex++;
    }
  }
  return hits;
}

function hasTrace(sentence, markers) {
  const t = sentence.toLocaleLowerCase('tr');
  return markers.some((re) => { re.lastIndex = 0; return re.test(sentence) || re.test(t); });
}

/**
 * "Author trace" rule: in the validation tests ZeroGPT flagged runs of plain,
 * impersonal information sentences and passed sentences carrying a voice
 * (first person, opinion, question, analogy, distance to the source).
 * A paragraph fails if it has a run of `run` or more bare sentences, or if fewer
 * than `ratio` of its sentences carry a trace (paragraphs of 3+ sentences; 0 disables).
 * Thresholds were calibrated so the 0% samples pass and the AI originals fail.
 */
function authorTraceRule(id, paragraphs, markers, run, ratio) {
  const hits = [];
  let bare = 0;
  let total = 0;
  for (const p of paragraphs) {
    const flags = p.sentences.map((s) => hasTrace(s.text, markers));
    total += flags.length;
    bare += flags.filter((f) => !f).length;
    let streak = 0;
    let longest = 0;
    let streakStart = 0;
    let bestStart = 0;
    flags.forEach((f, i) => {
      if (!f) {
        if (streak === 0) streakStart = i;
        streak++;
        if (streak > longest) { longest = streak; bestStart = streakStart; }
      } else streak = 0;
    });
    const traced = flags.filter(Boolean).length;
    const share = flags.length ? traced / flags.length : 1;
    if (longest >= run || (ratio > 0 && flags.length >= 3 && share < ratio)) {
      const bareOnes = p.sentences.slice(bestStart, bestStart + Math.max(longest, 1));
      hits.push({
        paragraph: p.index,
        line: p.line,
        text: bareOnes[0] ? bareOnes[0].text : p.sentences[0].text,
        note: `art arda ${longest} çıplak bilgi cümlesi; izli cümle oranı %${Math.round(share * 100)}`,
        bare: bareOnes.map((s) => s.text),
      });
    }
  }
  const r = rule(id, 'uyari', 'Bilgi cümleleri çıplak değil (yazar izi var)', null, null, hits);
  r.detail = `${bare}/${total} cümlede yazar izi yok` + (hits.length ? `; ${hits.length} paragraf sınırı aşıyor` : '');
  return r;
}

/** Warn about paragraphs with no number and no proper noun after the first word. */
function concreteDetailRule(id, paragraphs) {
  const hits = [];
  for (const p of paragraphs) {
    const hasNumber = /\d/.test(p.text);
    const hasProper = p.sentences.some((s) => /\s[\p{Lu}][\p{Ll}]+/u.test(s.text.replace(/^\S+/, '')));
    if (!hasNumber && !hasProper) hits.push({ paragraph: p.index, line: p.line, text: p.sentences[0].text, note: 'sayı, yer, kişi ya da çalışma adı yok' });
  }
  return rule(id, 'uyari', 'Her paragrafta somut bir öğe var', null, null, hits);
}

/**
 * Statistics stated without any voice were the most reliably flagged sentences
 * in both languages ("In 1900, one person in eight…", "BM … yüzde 70'e…").
 */
const STAT = /%|\bper ?cent\b|\bpercent(age)?\b|(?<!\p{L})yüzde(?!\p{L})|(?<!\p{L})oran\p{L}*|\b\d[\d.,]*\s?(million|billion|milyon|milyar)\b|\bone (\w+ )?in (two|three|four|five|six|seven|eight|nine|ten|\d+)\b|(?<!\p{L})her \p{L}+ kişiden/iu;

function bareStatisticRule(id, paragraphs, markers) {
  const hits = [];
  for (const p of paragraphs) {
    for (const s of p.sentences) {
      if (STAT.test(s.text) && !hasTrace(s.text, markers)) hits.push({ paragraph: p.index, line: p.line, text: s.text, note: 'istatistik yazar izi olmadan verilmiş' });
    }
  }
  return rule(id, 'uyari', 'İstatistikler çıplak değil (görüş, kaynak mesafesi ya da birinci şahısla veriliyor)', null, null, hits);
}

/** Text-level share of short sentences, plus a per-paragraph warning. */
function shortSentenceRules(prefix, paragraphs, sentences, maxWords, minShare) {
  const short = sentences.filter((s) => s.words <= maxWords).length;
  const share = sentences.length ? short / sentences.length : 0;
  const text = rule(`${prefix}.ritim.kisa-oran`, 'uyari', `Cümlelerin en az %${Math.round(minShare * 100)}'i kısa (≤${maxWords} kelime)`,
    share >= minShare, `%${Math.round(share * 100)} (${short}/${sentences.length})`);
  const para = rule(`${prefix}.ritim.kisa-paragraf`, 'uyari', `Her paragrafta ≤${maxWords} kelimelik bir cümle var`, null, null,
    paragraphs.filter((p) => p.sentences.length >= 3 && !p.sentences.some((s) => s.words <= maxWords))
      .map((p) => ({ paragraph: p.index, line: p.line, text: p.sentences[0].text, note: 'paragrafta kısa cümle yok' })));
  return [text, para];
}

module.exports = { rule, regexHits, hasTrace, authorTraceRule, concreteDetailRule, bareStatisticRule, shortSentenceRules, STAT };
