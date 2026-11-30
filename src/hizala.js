'use strict';

// Paragraph splitting, paragraph alignment and word-level diff.
// Used by `anlam` (meaning check) and `fark` (how much of the humanizer text was changed).

const { countWords } = require('./text');

/** Short line without sentence punctuation: a heading, title or label. */
function isHeading(p) {
  return !/[.!?…:;"”’)\]]$/.test(p) && countWords(p) <= 12;
}

/**
 * Split on blank lines. Lines inside a paragraph are joined with a space.
 * @param {string} text
 * @param {{headings?: boolean}} [opts] headings: keep heading-like lines (default true)
 */
function paragraphs(text, { headings = true } = {}) {
  return text
    .replace(/\r\n?/g, '\n')
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, ' ').trim())
    .filter((p) => p && (headings || !isHeading(p)));
}

function words(s) {
  return s.match(/\S+/g) || [];
}

function wordSet(s) {
  return new Set((s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []).filter((w) => w.length > 2 || /\d/.test(w)));
}

/** Overlap of content words, 0..1 (Dice coefficient). */
function similarity(a, b) {
  const A = wordSet(a); const B = wordSet(b);
  if (!A.size || !B.size) return 0;
  let common = 0;
  for (const w of A) if (B.has(w)) common++;
  return (2 * common) / (A.size + B.size);
}

/**
 * Align two paragraph lists in order (dynamic programming, like a sequence alignment).
 * Returns pairs {a, b} where a or b may be null (paragraph only on one side).
 */
function align(A, B, minSim = 0.12) {
  const n = A.length; const m = B.length;
  const S = Array.from({ length: n }, (_, i) => B.map((b) => similarity(A[i], b)));
  const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      const match = S[i][j] >= minSim ? S[i][j] + D[i + 1][j + 1] : -Infinity;
      D[i][j] = Math.max(match, D[i + 1][j], D[i][j + 1]);
    }
  }
  const pairs = [];
  let i = 0; let j = 0;
  while (i < n && j < m) {
    const match = S[i][j] >= minSim ? S[i][j] + D[i + 1][j + 1] : -Infinity;
    if (match === D[i][j]) { pairs.push({ a: i, b: j, sim: S[i][j] }); i++; j++; }
    else if (D[i + 1][j] === D[i][j]) { pairs.push({ a: i, b: null }); i++; }
    else { pairs.push({ a: null, b: j }); j++; }
  }
  while (i < n) pairs.push({ a: i++, b: null });
  while (j < m) pairs.push({ a: null, b: j++ });
  return pairs;
}

/** Number of words kept in order (longest common subsequence). */
function lcs(x, y) {
  if (!x.length || !y.length) return 0;
  let prev = new Uint32Array(y.length + 1);
  let cur = new Uint32Array(y.length + 1);
  for (let i = 1; i <= x.length; i++) {
    for (let j = 1; j <= y.length; j++) {
      cur[j] = x[i - 1] === y[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    }
    [prev, cur] = [cur, prev];
  }
  return prev[y.length];
}

/** Share of words changed between two texts, 0..1. */
function changedShare(a, b) {
  const x = words(a); const y = words(b);
  const len = Math.max(x.length, y.length);
  return len ? 1 - lcs(x, y) / len : 0;
}

module.exports = { paragraphs, isHeading, words, similarity, align, lcs, changedShare };
