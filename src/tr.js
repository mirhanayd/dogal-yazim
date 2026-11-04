'use strict';

const { allSentences, mean } = require('./text');
const { rule, authorTraceRule, concreteDetailRule, bareStatisticRule, shortSentenceRules } = require('./common');

const LIMITS = {
  avgMin: 8, avgMax: 14, maxSentence: 22, shortSentence: 6,
  mektedirShare: 0.10, mektedirPerParagraph: 1, passivePerParagraph: 1,
  dirPerParagraph: 2, semicolonsPerParagraph: 1, sameEndingRun: 3, bareRun: 4, traceRatio: 0, shortShare: 0.15,
};

const L = '\\p{L}';
const lower = (s) => s.toLocaleLowerCase('tr');
// Whole-word helper that works with Turkish letters (\b does not).
const W = (body) => new RegExp(`(?<!${L})(?:${body})(?!${L})`, 'gu');
// Non-global variant for .test() calls (no lastIndex state).
const Wt = (body) => new RegExp(`(?<!${L})(?:${body})(?!${L})`, 'u');

const BANNED = [
  ['Bu bağlamda', W('bu bağlamda')],
  ['Bununla birlikte', W('bununla birlikte')],
  ['Bunun yanı sıra', W('bunun yanı sıra')],
  ['Dolayısıyla', W('dolayısıyla')],
  ['Sonuç olarak', W('sonuç olarak')],
  ['Buna karşılık', W('buna karşılık')],
  ['Öte yandan', W('öte yandan')],
  ['cümle başında "Ayrıca"', /^ayrıca(?!\p{L})/gu],
  ['… rol oynamaktadır', W(`rol oyna${L}*`)],
  ['önem taşır / taşımaktadır', W(`önem taşı${L}*`)],
  ['önem arz etmektedir', W(`önem arz ${L}*`)],
  ['kritik bir hâl', W('kritik bir h[âa]l')],
  ['ortaya koymaktadır', W(`ortaya koymakta${L}*`)],
  ['ele alınacaktır', W(`ele alınacak${L}*`)],
  ['değerlendirilecektir', W(`değerlendirilecek${L}*`)],
  ['göz önünde bulundurulduğunda', W(`göz önünde bulundur${L}*`)],
  ['söz konusu', W('söz konusu')],
  ['Günümüzde', W('günümüzde')],
  ['Son yıllarda giderek artan', W('son yıllarda giderek')],
  ['insanlık tarihinin en büyük', W('insanlık tarihinin')],
  ['yalnızca … değil, aynı zamanda', /(yalnızca|sadece)[^.]*?değil,?\s+aynı zamanda/gu],
  ['… ifade eden geniş bir kavram', W(`ifade eden geniş bir kavram${L}*`)],
  ['… kapsamaktadır', W(`kapsamakta${L}*`)],
];

// Markers seen in Turkish sentences ZeroGPT did not flag.
const TRACE = [
  Wt(`ben|bence|bana|beni|benim|biz|bize|bizi|bizim|bizce`),
  new RegExp(`${L}+(ımız|imiz|umuz|ümüz)${L}*(?!${L})`, 'u'),
  new RegExp(`${L}+(yorum|yoruz|dım|dim|dum|düm|tım|tim|tum|tüm|dık|dik|duk|dük|tık|tik|tuk|tük|malıyız|meliyiz|acağız|eceğiz|abiliriz|ebiliriz)(?!${L})`, 'u'),
  // Evidential -mış only as the sentence's predicate ("yaşıyormuş."), not participles like "Birleşmiş".
  new RegExp(`${L}+(mış|miş|muş|müş)(lar|ler)?["”’)]*[.!?…]*\\s*$`, 'u'),
  Wt(`bana göre|sanırım|galiba|aslında|açıkçası|doğrusu|belki|herhalde|tabii|yine de|zaten|epey|boşuna|işte|yani|bu yüzden|oysa|üstelik|bakılırsa|sanki|tıpkı|adeta|hâlâ`),
  /^(ama|fakat|yine de|peki|yani|hem)(?!\p{L})/u,
  /\?|:|—|–|\(|\)/,
];

function endingType(sentence) {
  const words = lower(sentence).match(/\p{L}+/gu) || [];
  const w = words[words.length - 1] || '';
  if (/(mekte|makta)(dır|dir)(lar|ler)?$/.test(w)) return '-mektedir';
  if (/(malı|meli)(dır|dir|yız|yiz)?$/.test(w)) return '-malı';
  if (/(ecek|acak)(tır|tir|lar|ler)?$/.test(w)) return '-ecek';
  if (/(mış|miş|muş|müş)(tır|tir|tur|tür)$/.test(w)) return 'geçmiş';
  // Copula -tır only follows a voiceless consonant (sıcaktır); after a vowel it is the
  // aorist of a causative verb (serinle-t-ir), so it falls through to geniş zaman.
  if (/(dır|dir|dur|dür)(lar|ler)?$/.test(w) || /[^aeıioöuü](tır|tir|tur|tür)(lar|ler)?$/.test(w)) return '-dır';
  if (/yor(um|sun|uz|lar|du|muş)?$/.test(w)) return '-iyor';
  if (/(dı|di|du|dü|tı|ti|tu|tü)(m|n|k|nız|niz|lar|ler)?$/.test(w) || /(mış|miş|muş|müş)$/.test(w)) return 'geçmiş';
  if (/(ar|er|ır|ir|ur|ür|maz|mez)(lar|ler)?$/.test(w)) return 'geniş zaman';
  return 'isim cümlesi';
}

function hitsOn(sentences, re, label) {
  const hits = [];
  for (const s of sentences) {
    const r = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
    const lt = lower(s.text);
    let m;
    while ((m = r.exec(lt)) !== null) {
      hits.push({ paragraph: s.paragraph, line: s.line, text: s.text, note: label || m[0] });
      if (m[0] === '') r.lastIndex++;
    }
  }
  return hits;
}

function check(paragraphs, text) {
  const sentences = allSentences(paragraphs);
  const results = [];
  const avg = mean(sentences.map((s) => s.words));

  results.push(rule('tr.ritim.ortalama', 'hata', 'Ortalama cümle uzunluğu 8–14 kelime',
    avg >= LIMITS.avgMin && avg <= LIMITS.avgMax, `ortalama ${avg.toFixed(1)} kelime`));
  results.push(rule('tr.ritim.uzun', 'hata', '22 kelimeyi geçen cümle yok', null, null,
    sentences.filter((s) => s.words > LIMITS.maxSentence).map((s) => ({ ...s, note: `${s.words} kelime` }))));
  results.push(...shortSentenceRules('tr', paragraphs, sentences, LIMITS.shortSentence, LIMITS.shortShare));

  // Verb endings
  const endings = sentences.map((s) => endingType(s.text));
  const mekCount = endings.filter((e) => e === '-mektedir').length;
  const share = sentences.length ? mekCount / sentences.length : 0;
  const mekHits = [];
  for (const p of paragraphs) {
    const inP = p.sentences.filter((s) => endingType(s.text) === '-mektedir');
    if (inP.length > LIMITS.mektedirPerParagraph) inP.forEach((s) => mekHits.push({ paragraph: p.index, line: p.line, text: s.text, note: `paragrafta ${inP.length} -mektedir` }));
  }
  results.push(rule('tr.ekler.mektedir-oran', 'hata', '-mektedir / -maktadır cümlelerin en fazla %10\'u',
    share <= LIMITS.mektedirShare, `%${Math.round(share * 100)} (${mekCount}/${sentences.length})`));
  results.push(rule('tr.ekler.mektedir-paragraf', 'hata', 'Paragrafta en fazla bir -mektedir', null, null, mekHits));
  results.push(rule('tr.ekler.ebilmektedir', 'hata', '-ebilmektedir / -abilmektedir yok (yerine -ebilir)', null, null,
    hitsOn(sentences, new RegExp(`${L}+(ebilmekte|abilmekte)${L}*`, 'gu'))));

  const runHits = [];
  for (const p of paragraphs) {
    const e = p.sentences.map((s) => endingType(s.text));
    let run = 1;
    for (let i = 1; i < e.length; i++) {
      run = e[i] === e[i - 1] ? run + 1 : 1;
      // Past-tense narration repeats naturally and passed in the tests, so it is exempt.
      const strictPair = run === 2 && (e[i] === '-mektedir' || e[i] === '-dır');
      if ((run === LIMITS.sameEndingRun && e[i] !== 'geçmiş') || strictPair) runHits.push({ paragraph: p.index, line: p.line, text: p.sentences[i].text, note: `art arda ${run} cümle "${e[i]}" ile bitiyor` });
    }
  }
  results.push(rule('tr.ekler.ayni-son', 'hata', 'Cümle sonları çeşitli (aynı ekle 3 ardışık cümle yok, geçmiş zaman hariç; -dır/-mektedir 2 ardışık yok)', null, null, runHits));

  const dirHits = [];
  for (const p of paragraphs) {
    const n = p.sentences.filter((s) => endingType(s.text) === '-dır').length;
    if (n > LIMITS.dirPerParagraph) dirHits.push({ paragraph: p.index, line: p.line, text: p.sentences[0].text, note: `paragrafta ${n} cümle -dır ile bitiyor` });
  }
  results.push(rule('tr.ekler.dir', 'uyari', 'Paragrafta en fazla iki "-dır" sonu', null, null, dirHits));

  // Rhythm details
  const semiHits = [];
  for (const p of paragraphs) {
    const n = (p.text.match(/;/g) || []).length;
    if (n > LIMITS.semicolonsPerParagraph) semiHits.push({ paragraph: p.index, line: p.line, text: p.sentences[0].text, note: `${n} noktalı virgül` });
  }
  results.push(rule('tr.ritim.noktali-virgul', 'hata', 'Paragrafta en fazla bir noktalı virgül', null, null, semiHits));
  results.push(rule('tr.ritim.uclu-liste', 'hata', 'Üçlü liste ("A, B ve C") yok', null, null,
    hitsOn(sentences, new RegExp(`${L}+(?: ${L}+){0,2}, ${L}+(?: ${L}+){0,2},? (?:ve|veya|ya da) ${L}+`, 'gu'))));
  const relHits = sentences.filter((s) => (lower(s.text).match(new RegExp(`${L}+(an|en|dığı|diği|duğu|düğü|tığı|tiği|tuğu|tüğü|acağı|eceği)(?!${L})`, 'gu')) || []).length > 2)
    .map((s) => ({ ...s, note: 'birden fazla sıfat-fiil yan cümlesi olabilir' }));
  results.push(rule('tr.ritim.sifat-fiil', 'uyari', 'Cümlede en fazla bir sıfat-fiil yan cümlesi', null, null, relHits));

  // Patterns
  const banned = [];
  for (const [label, re] of BANNED) banned.push(...hitsOn(sentences, re, label));
  results.push(rule('tr.kalip.yasakli', 'hata', 'Yasaklı kalıp yok', null, null, banned));

  // Passive and agent
  results.push(rule('tr.edilgen.tarafindan', 'hata', '"tarafından" yok (yerine "X\'in yaptığı")', null, null,
    hitsOn(sentences, W('tarafından'))));
  const passHits = [];
  const passiveRe = new RegExp(`${L}+(ıl|il|ul|ül|ın|in|un|ün)(makta|mekte)${L}*|${L}+(ıl|il|ul|ül)(mıştır|miştir|muştur|müştür)(?!${L})`, 'gu');
  for (const p of paragraphs) {
    const n = (lower(p.text).match(passiveRe) || []).length;
    if (n > LIMITS.passivePerParagraph) passHits.push({ paragraph: p.index, line: p.line, text: p.sentences[0].text, note: `${n} edilgen (-ılmakta / -ilmiştir)` });
  }
  results.push(rule('tr.edilgen.yogunluk', 'hata', 'Paragrafta en fazla bir edilgen (-ılmakta, -ilmiştir)', null, null, passHits));

  // Voice
  results.push(authorTraceRule('tr.yazar-izi', paragraphs, TRACE, LIMITS.bareRun, LIMITS.traceRatio));
  results.push(bareStatisticRule('tr.yazar-izi.istatistik', paragraphs, TRACE));
  const usesWe = TRACE[0].test(lower(text)) || TRACE[1].test(lower(text)) || /(malıyız|meliyiz|yoruz|dık|dik|duk|dük)(?!\p{L})/u.test(lower(text));
  results.push(rule('tr.ses.biz', 'uyari', 'Metinde en az bir "biz" / birinci şahıs ifadesi var', usesWe, usesWe ? '' : 'birinci şahıs yok'));
  results.push(concreteDetailRule('tr.ses.somut', paragraphs));

  // TDK spelling consistency
  const straight = /['"]/.test(text);
  const curly = /[’‘“”]/.test(text);
  results.push(rule('tr.yazim.tirnak', 'uyari', 'Kesme işareti ve tırnak tek tip', !(straight && curly), straight && curly ? 'düz (\' ") ve kıvrık (’ “) karışık' : ''));
  results.push(rule('tr.yazim.dahil', 'uyari', 'TDK: "dâhil" (düzeltme işaretiyle)', null, null, hitsOn(sentences, W('dahil'), 'dahil → dâhil')));
  const pct = /%\s?\d/.test(text);
  const yuzde = /yüzde\s+\d/i.test(text);
  results.push(rule('tr.yazim.yuzde', 'uyari', 'Yüzde tek biçimde ("%70" ya da "yüzde 70")', !(pct && yuzde), pct && yuzde ? 'iki biçim karışık' : ''));

  return results;
}

module.exports = { check, LIMITS, endingType };
