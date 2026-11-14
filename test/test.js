'use strict';
// Regression tests: run with `npm test`.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { kontrol } = require('../src');
const { endingType } = require('../src/tr');

const fx = (f) => fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8');
let n = 0;
const t = (name, fn) => { fn(); n++; console.log(`ok - ${name}`); };

// Calibration: texts that scored 0% on ZeroGPT pass; the others fail.
for (const f of ['en_zero.txt', 'tr_zero.txt']) t(`${f} geçer`, () => assert.strictEqual(kontrol(fx(f)).passed, true));
// AI originals still break the hard style rules (banned phrases, -mektedir, triads).
// The checker does not predict ZeroGPT: en_vcd_original.txt scored 100% and the
// en_vcd_humanized.txt 0%, so no pass/fail is asserted for them or the *_rules_v1 texts.
for (const f of ['en_ai_original.txt', 'en_humanized.txt', 'tr_ai_original.txt', 'tr_humanized.txt']) {
  t(`${f} kalır`, () => assert.strictEqual(kontrol(fx(f)).passed, false));
}

t('dil algılama', () => {
  assert.strictEqual(kontrol(fx('tr_zero.txt')).lang, 'tr');
  assert.strictEqual(kontrol(fx('en_zero.txt')).lang, 'en');
});

t('Türkçe fiil sonları', () => {
  assert.strictEqual(endingType('Bu durum riskler oluşturmaktadır.'), '-mektedir');
  assert.strictEqual(endingType('Kentler daha sıcaktır.'), '-dır');
  assert.strictEqual(endingType('Araştırmalar bunu gösteriyor.'), '-iyor');
  assert.strictEqual(endingType('Ağaçlar çevreyi serinletir.'), 'geniş zaman');
  assert.strictEqual(endingType('Hastalar erken taburcu oldu.'), 'geçmiş');
  assert.strictEqual(endingType('Bu hızlı bir değişim.'), 'isim cümlesi');
});

t('çıplak istatistik yakalanır, sesli istatistik geçer', () => {
  const bare = kontrol('1900 yılında her sekiz kişiden biri kentte yaşıyordu. Bu çok hızlı. Kentlerimiz hazır değildi.', { lang: 'tr' });
  assert.ok(bare.results.find((r) => r.id === 'tr.yazar-izi.istatistik' && !r.ok && r.severity === 'uyari'));
  const voiced = kontrol('Bir rakam beni şaşırttı: 1900\'de her sekiz kişiden biri kentte yaşıyormuş. Bu çok hızlı. Kentlerimiz hazır değildi.', { lang: 'tr' });
  assert.ok(voiced.results.find((r) => r.id === 'tr.yazar-izi.istatistik' && r.ok));
});

t('yasaklı İngilizce kelime', () => {
  const r = kontrol('Green spaces play a crucial role. Furthermore, they foster community. I like them.', { lang: 'en' });
  const hits = r.results.find((x) => x.id === 'en.kelime.yasakli').hits.map((h) => h.note);
  assert.ok(hits.includes('crucial') && hits.includes('furthermore') && hits.includes('foster'));
});

t('CLI çıkış kodları', () => {
  const bin = path.join(__dirname, '..', 'bin', 'dogal-yazim.js');
  assert.strictEqual(spawnSync('node', [bin, 'kontrol', path.join(__dirname, 'fixtures', 'tr_zero.txt')]).status, 0);
  assert.strictEqual(spawnSync('node', [bin, 'kontrol', path.join(__dirname, 'fixtures', 'tr_ai_original.txt')]).status, 1);
  assert.strictEqual(spawnSync('node', [bin, 'kontrol', '--dil', 'xx', 'a.txt']).status, 2);
});

t('MCP el sıkışma, araç listesi ve çağrı', () => {
  const bin = path.join(__dirname, '..', 'bin', 'dogal-yazim.js');
  const msgs = [
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '0' } } },
    { jsonrpc: '2.0', method: 'notifications/initialized' },
    { jsonrpc: '2.0', id: 2, method: 'tools/list' },
    { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'dogal_yazim_kontrol', arguments: { metin: fx('tr_zero.txt') } } },
    { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'dogal_yazim_kurallar', arguments: { dil: 'tr' } } },
  ];
  const out = spawnSync('node', [bin, 'mcp'], { input: msgs.map((m) => JSON.stringify(m)).join('\n') + '\n' }).stdout.toString();
  const res = out.trim().split('\n').map((l) => JSON.parse(l));
  assert.strictEqual(res.length, 4);
  assert.strictEqual(res[0].result.serverInfo.name, 'dogal-yazim');
  assert.deepStrictEqual(res[1].result.tools.map((x) => x.name), ['dogal_yazim_kontrol', 'dogal_yazim_kurallar']);
  assert.strictEqual(res[2].result.structuredContent.gecti, true);
  assert.ok(res[3].result.content[0].text.includes('Türkçe yazım kuralları'));
});

console.log(`\n${n} test geçti`);
