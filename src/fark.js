'use strict';

// How much of the humanizer output was changed while fixing it.
// Measured on the VCD report (14 Nov 2026, ZeroGPT, same section):
//   raw humanizer 6.5% AI · 16% of words changed 15.8% · 36% changed 74.7%.
// The more of the text you rewrite yourself, the more of it the detector flags.

const { paragraphs, align, changedShare } = require('./hizala');

const LIMITS = { iyi: 0.15, dikkat: 0.25 };

function verdict(x) {
  if (x <= LIMITS.iyi) return 'iyi';
  if (x <= LIMITS.dikkat) return 'dikkat';
  return 'fazla';
}

/**
 * @param {string} raw humanizer output, untouched
 * @param {string} edited your fixed version
 */
function fark(raw, edited) {
  const A = paragraphs(raw); const B = paragraphs(edited);
  const items = [];
  for (const { a, b } of align(A, B, 0.05)) {
    if (a === null || b === null) { items.push({ ham: a === null ? null : a + 1, duzeltilmis: b === null ? null : b + 1, oran: 1, karar: 'fazla', metin: (b === null ? A[a] : B[b]) }); continue; }
    const oran = changedShare(A[a], B[b]);
    items.push({ ham: a + 1, duzeltilmis: b + 1, oran, karar: verdict(oran), metin: B[b] });
  }
  const toplam = changedShare(A.join('\n\n'), B.join('\n\n'));
  return { toplam, karar: verdict(toplam), items };
}

function pct(x) { return `%${Math.round(x * 100)}`; }

function formatFark(r) {
  const out = [`dogal-yazim fark · değişen kelime: ${pct(r.toplam)} (${r.karar})`];
  out.push(`Ölçüt: ≤${pct(LIMITS.iyi)} iyi, ≤${pct(LIMITS.dikkat)} dikkat, üstü fazla. VCD raporunda %16 değişiklik %15,8 AI, %36 değişiklik %74,7 AI verdi.`);
  const bad = r.items.filter((x) => x.karar !== 'iyi').sort((x, y) => y.oran - x.oran);
  if (bad.length) out.push('', 'En çok değiştirilen paragraflar (ZeroGPT önce bunları işaretler):');
  for (const it of bad.slice(0, 10)) {
    out.push(`  ${pct(it.oran).padStart(4)} ${it.karar.padEnd(6)} ¶${it.duzeltilmis ?? '-'}: "${it.metin.slice(0, 70)}${it.metin.length > 70 ? '…' : ''}"`);
  }
  return out.join('\n');
}

module.exports = { fark, formatFark, LIMITS };
