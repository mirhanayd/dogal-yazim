'use strict';

const { segment, allSentences, countWords, detectLanguage, snippet } = require('./text');
const en = require('./en');
const tr = require('./tr');

/**
 * Check a text against the rules.
 * @param {string} text
 * @param {{lang?: 'en'|'tr'|'auto'}} [opts]
 */
function kontrol(text, opts = {}) {
  const lang = !opts.lang || opts.lang === 'auto' ? detectLanguage(text) : opts.lang;
  const paragraphs = segment(text);
  const sentences = allSentences(paragraphs);
  if (!sentences.length) {
    return { lang, stats: { words: 0, sentences: 0, paragraphs: 0 }, passed: false, errors: 0, warnings: 0, results: [], message: 'Metinde cümle bulunamadı.' };
  }
  const results = (lang === 'tr' ? tr : en).check(paragraphs, text);
  const errors = results.filter((r) => !r.ok && r.severity === 'hata').length;
  const warnings = results.filter((r) => !r.ok && r.severity === 'uyari').length;
  return {
    lang,
    stats: {
      words: countWords(paragraphs.map((p) => p.text).join(' ')),
      sentences: sentences.length,
      paragraphs: paragraphs.length,
    },
    passed: errors === 0,
    errors,
    warnings,
    results,
  };
}

function formatReport(report, { verbose = false, maxHits = 5 } = {}) {
  const out = [];
  const langName = report.lang === 'tr' ? 'Türkçe' : 'İngilizce';
  out.push(`dogal-yazim · ${langName} · ${report.stats.words} kelime, ${report.stats.sentences} cümle, ${report.stats.paragraphs} paragraf`);
  if (report.message) { out.push(report.message); return out.join('\n'); }
  out.push(report.passed
    ? `SONUÇ: GEÇTİ — ${report.warnings} uyarı`
    : `SONUÇ: GEÇMEDİ — ${report.errors} hata, ${report.warnings} uyarı`);
  out.push('Not: Bu sonuç stil kurallarını ölçer, ZeroGPT skorunu tahmin etmez. %0 için: dogal-yazim akis');
  out.push('');
  const failed = report.results.filter((r) => !r.ok);
  const order = (r) => (r.severity === 'hata' ? 0 : 1);
  for (const r of failed.sort((a, b) => order(a) - order(b))) {
    out.push(`[${r.severity === 'hata' ? 'HATA' : 'UYARI'}] ${r.title}${r.detail ? ` — ${r.detail}` : ''}  (${r.id})`);
    const hits = verbose ? r.hits : r.hits.slice(0, maxHits);
    for (const h of hits) {
      const where = h.paragraph ? `paragraf ${h.paragraph}, satır ${h.line}` : '';
      out.push(`    ${where}: ${h.note ? `[${h.note}] ` : ''}"${snippet(h.text)}"`);
      if (verbose && h.bare) h.bare.slice(1).forEach((b) => out.push(`        · "${snippet(b)}"`));
    }
    if (!verbose && r.hits.length > maxHits) out.push(`    … ${r.hits.length - maxHits} yer daha (--ayrinti ile hepsi)`);
  }
  if (verbose) {
    out.push('');
    for (const r of report.results.filter((x) => x.ok)) out.push(`[TAMAM] ${r.title}${r.detail ? ` — ${r.detail}` : ''}`);
  }
  return out.join('\n');
}

const { anlam, formatAnlam } = require('./anlam');
const { fark, formatFark } = require('./fark');
const { parcala, formatParcala } = require('./parcala');
const { ozet } = require('./ozet');

module.exports = { kontrol, formatReport, anlam, formatAnlam, fark, formatFark, parcala, formatParcala, ozet };
