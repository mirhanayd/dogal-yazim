'use strict';

// Split a text into pieces for a humanizer (word limit) or for ZeroGPT (character limit).
// Pieces always end at a paragraph boundary; a paragraph longer than the limit is split
// at sentence boundaries. Paragraph breaks inside a piece are kept, so the humanizer
// output can be mapped back paragraph by paragraph.

const { paragraphs } = require('./hizala');
const { countWords } = require('./text');

function splitSentences(p) {
  return p.split(/(?<=[.!?…])\s+(?=["“(]?[\p{Lu}\d])/u);
}

function size(s, mode) { return mode === 'kelime' ? countWords(s) : s.length; }

/**
 * @param {string} text
 * @param {{kelime?: number, karakter?: number, basliklar?: boolean}} opts
 *   kelime: max words per piece (humanizer, aihumanize free = 200)
 *   karakter: max characters per piece (ZeroGPT free = 15000)
 *   basliklar: keep heading lines (default: kept for humanizer, dropped for ZeroGPT)
 */
function parcala(text, opts = {}) {
  const mode = opts.karakter ? 'karakter' : 'kelime';
  const limit = opts.karakter || opts.kelime || 200;
  const keepHeadings = opts.basliklar ?? mode === 'kelime';
  const sep = '\n\n';
  const units = [];
  for (const p of paragraphs(text, { headings: keepHeadings })) {
    if (size(p, mode) <= limit) { units.push({ text: p, join: sep }); continue; }
    // long paragraph: cut at sentences, pieces of the same paragraph are joined by a space
    let cur = '';
    for (const s of splitSentences(p)) {
      if (cur && size(cur + ' ' + s, mode) > limit) { units.push({ text: cur, join: sep, cut: true }); cur = s; } else cur = cur ? cur + ' ' + s : s;
    }
    if (cur) units.push({ text: cur, join: sep, cut: true });
  }
  const pieces = [];
  let cur = null;
  for (const u of units) {
    if (cur && size(cur.text + sep + u.text, mode) <= limit) { cur.text += sep + u.text; cur.paragraflar++; } else { cur = { text: u.text, paragraflar: 1 }; pieces.push(cur); }
  }
  return pieces.map((p, i) => ({ no: i + 1, kelime: countWords(p.text), karakter: p.text.length, paragraflar: p.paragraflar, metin: p.text }));
}

function formatParcala(pieces, opts = {}) {
  const unit = opts.karakter ? 'karakter' : 'kelime';
  return pieces.map((p) => `=== parça ${p.no}/${pieces.length} · ${p.kelime} kelime · ${p.karakter} karakter · ${p.paragraflar} paragraf (sınır: ${opts.karakter || opts.kelime || 200} ${unit}) ===\n${p.metin}`).join('\n\n');
}

module.exports = { parcala, formatParcala };
