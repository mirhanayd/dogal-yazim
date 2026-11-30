'use strict';

// Meaning check: compare a rewritten text (humanizer output, edited text) with the original,
// paragraph by paragraph. Humanizers drop sentences, swap terms, invent numbers and change
// hedges; this lists every such place so only those words get fixed.

const { paragraphs, align } = require('./hizala');
const { detectLanguage } = require('./text');

const EN_NUM = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
  nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};
const TR_NUM = {
  sıfır: 0, bir: 1, iki: 2, üç: 3, dört: 4, beş: 5, altı: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10,
  yirmi: 20, otuz: 30, kırk: 40, elli: 50, altmış: 60, yetmiş: 70, seksen: 80, doksan: 90,
};
const MULT = { hundred: 100, thousand: 1000, million: 1e6, yüz: 100, bin: 1000, milyon: 1e6 };

/** Turn spelled-out numbers into digits so "nine thousand" matches "9,000". */
function spellOut(text, lang) {
  const table = lang === 'tr' ? TR_NUM : EN_NUM;
  const names = Object.keys(table).concat(Object.keys(MULT)).sort((a, b) => b.length - a.length).join('|');
  const re = new RegExp(`(?<![\\p{L}])((?:${names})(?:[\\s-]+(?:${names}))*)(?![\\p{L}])`, 'giu');
  return text.replace(re, (whole) => {
    const parts = whole.toLowerCase().split(/[\s-]+/);
    if (lang === 'tr' && parts.length === 1 && parts[0] === 'bir') return whole; // "bir" is mostly the article
    if (lang !== 'tr' && parts.length === 1 && parts[0] === 'one') return whole;
    let total = 0; let cur = 0; let any = false;
    for (const w of parts) {
      if (w in table) { cur += table[w]; any = true; } else if (w in MULT) { cur = (cur || 1) * MULT[w]; total += cur; cur = 0; any = true; }
    }
    return any ? String(total + cur) : whole;
  });
}

/** Numbers as a sorted list of normalised strings (commas, plus signs, % and "percent/yüzde" removed). */
function numbers(text, lang) {
  const t = spellOut(text, lang);
  const out = [];
  for (const m of t.matchAll(/(?<![\p{L}\d.])[+−-]?\d[\d,]*(?:[.,]\d+)?/gu)) {
    let n = m[0].replace(/^\+/, '').replace('−', '-');
    n = /^\-?\d{1,3}(,\d{3})+$/.test(n) ? n.replace(/,/g, '') : n.replace(',', '.');
    out.push(n.replace(/^-/, ''));
  }
  return out;
}

// Approximators count only before a number ("about 30%", not "talk about").
const APPROX = {
  en: ['about', 'around', 'roughly', 'nearly', 'almost', 'approximately', 'some', 'over', 'under'],
  tr: ['yaklaşık', 'aşağı yukarı', 'neredeyse', 'kadar', 'civarında'],
};
// Epistemic hedges: losing one makes a claim stronger, adding one makes it weaker.
const HEDGES = {
  en: ['may', 'might', 'could', 'probably', 'possibly', 'likely', 'perhaps', 'I think', 'I guess', 'I believe', 'seems',
    'appears', 'suggests', 'as far as I can tell', 'by my count', 'if I read'],
  tr: ['sanırım', 'bence', 'belki', 'muhtemelen', 'galiba', 'gibi görünüyor', 'olabilir', 'bana göre', 'anladığım kadarıyla'],
};
// Quantifiers: losing one changes scope ("only on random" → "on random").
const QUANT = {
  en: ['only', 'never', 'always', 'every', 'all', 'most', 'none', 'often', 'rarely', 'usually', 'each'],
  tr: ['yalnızca', 'sadece', 'hiç', 'her', 'hep', 'çoğu', 'bazı', 'genellikle', 'sık sık', 'nadiren'],
};
const NEGATION = { en: /\b(not|no|never|none|nothing|cannot|without)\b|n't\b/gi, tr: /\b(değil|yok|hiç|asla)\b/gi };

function countOf(text, phrase) {
  const re = new RegExp(`(?<![\\p{L}])${phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`, 'giu');
  return (text.match(re) || []).length;
}

/** Terms that must survive: acronyms, model names, versions, file paths, hashes, citations. */
function keyTerms(text) {
  const found = new Set();
  const add = (re) => { for (const m of text.matchAll(re)) found.add(m[0]); };
  add(/\b[\p{Lu}][\p{Lu}\d]{1,}(?:-[\p{L}\d.]+)*\b/gu); // VCD, POPE, F1, A100, LLaVA-1.5 (partly), M3ID
  add(/\b[\p{L}]*[\p{Ll}][\p{Lu}][\p{L}\d.-]*\b/gu); // camelCase-ish: LLaVA, aihumanize-style names
  add(/\b[\w.-]+\/[\w./-]*|\b[\w-]+\.(?:md|txt|sh|py|json|pdf|csv|docx|js)\b/g); // paths and files
  add(/\b[0-9a-f]{7,40}\b/g); // git hashes
  add(/\b\p{Lu}[\p{Ll}]+ et al\./gu);
  add(/\(\s*[^()]*\b(?:19|20)\d{2}\)/g); // (Author, 2024)
  return [...found].filter((t) => t.length > 1 && !/^\d+$/.test(t));
}

function diffList(a, b) {
  const left = [...b]; const lost = [];
  for (const x of a) { const k = left.indexOf(x); if (k >= 0) left.splice(k, 1); else lost.push(x); }
  return lost;
}

function sentences(p) {
  return p.split(/(?<=[.!?])\s+(?=["“(]?[\p{Lu}\d])/u).filter(Boolean);
}

/**
 * Compare a paragraph pair. Returns {errors:[], warnings:[]} in Turkish.
 */
function checkPair(orig, neu, lang) {
  const errors = []; const warnings = [];
  const lostNums = [...new Set(diffList(numbers(orig, lang), numbers(neu, lang)))];
  const newNums = [...new Set(diffList(numbers(neu, lang), numbers(orig, lang)))];
  if (lostNums.length) errors.push(`kaybolan sayı: ${lostNums.join(', ')}`);
  if (newNums.length) errors.push(`yeni sayı (uydurulmuş olabilir): ${newNums.join(', ')}`);
  const low = neu.toLowerCase();
  const lostTerms = keyTerms(orig).filter((t) => !low.includes(t.toLowerCase()));
  if (lostTerms.length) errors.push(`kaybolan terim/atıf/dosya: ${lostTerms.join(', ')}`);
  for (const s of sentences(orig)) {
    const nums = numbers(s, lang);
    const terms = keyTerms(s);
    if (nums.length + terms.length >= 2 && nums.every((x) => lostNums.includes(x)) && terms.every((x) => lostTerms.includes(x))) {
      errors.push(`düşmüş olabilir: "${s.length > 110 ? s.slice(0, 109) + '…' : s}"`);
    }
  }
  const approx = (t, w) => (spellOut(t, lang).match(new RegExp(`(?<![\\p{L}])${w}\\s+[+−-]?\\d`, 'giu')) || []).length;
  for (const h of APPROX[lang]) {
    const a = approx(orig, h); const b = approx(neu, h);
    if (a > b) warnings.push(`yaklaşıklık kayboldu: "${h} <sayı>"`);
    else if (b > a) warnings.push(`yaklaşıklık eklendi: "${h} <sayı>"`);
  }
  for (const h of HEDGES[lang]) {
    const a = countOf(orig, h); const b = countOf(neu, h);
    if (a > b) warnings.push(`çekince kayboldu (iddia güçlendi): "${h}"`);
    else if (b > a && a === 0) warnings.push(`çekince eklendi (iddia zayıfladı): "${h}"`);
  }
  for (const h of QUANT[lang]) {
    if (countOf(orig, h) > countOf(neu, h)) warnings.push(`niceleyici kayboldu: "${h}"`);
  }
  const negA = (orig.match(NEGATION[lang]) || []).length; const negB = (neu.match(NEGATION[lang]) || []).length;
  if (negA !== negB) warnings.push(`olumsuzluk sayısı değişti (${negA} → ${negB}): iddia tersine dönmüş olabilir`);
  const qA = (orig.match(/\?/g) || []).length; const qB = (neu.match(/\?/g) || []).length;
  if (qA !== qB) warnings.push(`soru sayısı değişti (${qA} → ${qB})`);
  return { errors, warnings };
}

/**
 * @param {string} original
 * @param {string} rewritten
 * @param {{lang?: 'en'|'tr'|'auto'}} [opts]
 */
function anlam(original, rewritten, opts = {}) {
  const lang = !opts.lang || opts.lang === 'auto' ? detectLanguage(original) : opts.lang;
  const A = paragraphs(original); const B = paragraphs(rewritten);
  const items = [];
  for (const { a, b } of align(A, B)) {
    if (b === null) { items.push({ orijinal: a + 1, yeni: null, hatalar: ['paragraf yok: humanizer atmış ya da başka paragrafa katmış'], uyarilar: [], metin: A[a] }); continue; }
    if (a === null) { items.push({ orijinal: null, yeni: b + 1, hatalar: [], uyarilar: ['orijinalde karşılığı olmayan paragraf'], metin: B[b] }); continue; }
    const r = checkPair(A[a], B[b], lang);
    items.push({ orijinal: a + 1, yeni: b + 1, hatalar: r.errors, uyarilar: r.warnings, metin: B[b] });
  }
  const errors = items.reduce((s, x) => s + x.hatalar.length, 0);
  const warnings = items.reduce((s, x) => s + x.uyarilar.length, 0);
  return { lang, paragraflar: [A.length, B.length], gecti: errors === 0, hata: errors, uyari: warnings, items };
}

function formatAnlam(r) {
  const out = [`dogal-yazim anlam · ${r.lang === 'tr' ? 'Türkçe' : 'İngilizce'} · paragraf: orijinal ${r.paragraflar[0]}, yeni ${r.paragraflar[1]}`];
  out.push(r.gecti ? `SONUÇ: ANLAM KORUNMUŞ GÖRÜNÜYOR — ${r.uyari} uyarı (uyarıları gözle kontrol et)` : `SONUÇ: ${r.hata} anlam hatası, ${r.uyari} uyarı`);
  out.push('Düzeltirken: yalnızca yanlış kelimeyi değiştir. Düşen cümleyi kendin yazma, orijinal cümleyi humanizer\'a tekrar ver.');
  for (const it of r.items) {
    if (!it.hatalar.length && !it.uyarilar.length) continue;
    const where = it.orijinal === null ? `yeni ¶${it.yeni}` : `orijinal ¶${it.orijinal}${it.yeni ? ` → yeni ¶${it.yeni}` : ''}`;
    out.push('', `${where}: "${it.metin.slice(0, 70)}${it.metin.length > 70 ? '…' : ''}"`);
    it.hatalar.forEach((h) => out.push(`  [HATA] ${h}`));
    it.uyarilar.forEach((h) => out.push(`  [UYARI] ${h}`));
  }
  return out.join('\n');
}

module.exports = { anlam, formatAnlam, numbers, keyTerms, spellOut, checkPair };
