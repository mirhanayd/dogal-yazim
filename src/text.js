'use strict';

// Text segmentation shared by both languages.

const ABBREVIATIONS = [
  'e.g.', 'i.e.', 'etc.', 'vs.', 'Dr.', 'Mr.', 'Mrs.', 'Ms.', 'Prof.', 'St.', 'No.', 'Fig.', 'al.',
  'örn.', 'vb.', 'vs.', 'Doç.', 'Yrd.', 'bkz.', 'yy.', 'Dr.', 'Prof.'
];

const PLACEHOLDER = '\u0000';

function protectAbbreviations(text) {
  let out = text;
  for (const abbr of ABBREVIATIONS) {
    const safe = abbr.replace(/\./g, PLACEHOLDER);
    out = out.split(abbr).join(safe);
  }
  // decimals like 3.5 and initials like "J. Smith"
  out = out.replace(/(\d)\.(\d)/g, `$1${PLACEHOLDER}$2`);
  out = out.replace(/\b([A-ZÇĞİÖŞÜ])\.(\s)(?=[A-ZÇĞİÖŞÜ][a-zçğıöşü])/g, `$1${PLACEHOLDER}$2`);
  return out;
}

function restore(s) {
  return s.split(PLACEHOLDER).join('.');
}

function countWords(s) {
  const m = s.match(/[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu);
  return m ? m.length : 0;
}

/**
 * Split text into paragraphs and sentences, keeping 1-based line numbers.
 * Short lines that do not end with sentence punctuation are treated as headings and skipped.
 */
function segment(text) {
  const normalized = text.replace(/\r\n?/g, '\n');
  const lines = normalized.split('\n');
  const paragraphs = [];
  let buf = [];
  let startLine = 0;

  const flush = () => {
    if (!buf.length) return;
    const raw = buf.join(' ').replace(/\s+/g, ' ').trim();
    if (raw) paragraphs.push({ raw, line: startLine });
    buf = [];
  };

  lines.forEach((line, i) => {
    if (line.trim() === '') { flush(); return; }
    if (!buf.length) startLine = i + 1;
    buf.push(line.trim());
  });
  flush();

  const result = [];
  for (const p of paragraphs) {
    const isHeading = !/[.!?…:]["”’)]?$/.test(p.raw) && countWords(p.raw) <= 12;
    if (isHeading) continue;
    const protectedText = protectAbbreviations(p.raw);
    const parts = protectedText
      .split(/(?<=[.!?…])["”’)]?\s+(?=["“‘(]?[\p{Lu}\d])/u)
      .map((s) => restore(s).trim())
      .filter(Boolean);
    const sentences = parts.map((s) => ({ text: s, words: countWords(s) }));
    result.push({ index: result.length + 1, line: p.line, text: p.raw, sentences });
  }
  return result;
}

function allSentences(paragraphs) {
  const out = [];
  for (const p of paragraphs) {
    p.sentences.forEach((s, i) => out.push({ ...s, paragraph: p.index, position: i + 1, line: p.line }));
  }
  return out;
}

function mean(xs) { return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0; }

function detectLanguage(text) {
  const trChars = (text.match(/[çğıöşüÇĞİÖŞÜ]/g) || []).length;
  const letters = (text.match(/\p{L}/gu) || []).length || 1;
  const trWords = (text.match(/\b(ve|bir|bu|için|ile|olarak|daha|gibi|çok|değil)\b/gi) || []).length;
  return trChars / letters > 0.01 || trWords > 5 ? 'tr' : 'en';
}

function snippet(s, max = 90) {
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

module.exports = { segment, allSentences, countWords, mean, detectLanguage, snippet };
