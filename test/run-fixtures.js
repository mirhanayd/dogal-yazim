'use strict';
// Calibration run: every fixture with its ZeroGPT score next to the checker result.
const fs = require('fs');
const path = require('path');
const { kontrol } = require('../src');

const dir = path.join(__dirname, 'fixtures');
const cal = require('./calibration.json');
for (const f of fs.readdirSync(dir).sort()) {
  const r = kontrol(fs.readFileSync(path.join(dir, f), 'utf8'));
  const trace = r.results.find((x) => x.id.endsWith('yazar-izi'));
  const failed = r.results.filter((x) => !x.ok && x.severity === 'hata').map((x) => x.id.split('.').slice(1).join('.'));
  console.log(`${f.padEnd(22)} ZeroGPT ${String(cal[f] ? cal[f].zerogpt : '?').padStart(5)}%  ${r.passed ? 'GEÇTİ ' : 'GEÇMEDİ'}  hata=${r.errors} uyarı=${r.warnings}  iz: ${trace.detail}`);
  if (failed.length) console.log(`${''.padEnd(22)} ↳ ${failed.join(', ')}`);
}
