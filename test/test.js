'use strict';
// Regression tests: run with `npm test`.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { kontrol, anlam, fark, parcala, ozet } = require('../src');
const { spellOut, numbers } = require('../src/anlam');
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
  assert.deepStrictEqual(res[1].result.tools.map((x) => x.name), ['dogal_yazim_akis', 'dogal_yazim_parcala', 'dogal_yazim_anlam', 'dogal_yazim_fark', 'dogal_yazim_kontrol', 'dogal_yazim_kurallar']);
  assert.strictEqual(res[2].result.structuredContent.gecti, true);
  assert.ok(res[3].result.content[0].text.includes('Türkçe yazım kuralları'));
});


// --- humanizer workflow tools ---
const ORIG = [
  'VCD (Leng et al., 2024) needs no training. In my runs the model said yes to 6% of absent objects, about 14% on the hardest split.',
  'The gate skipped 61% to 71% of questions. Latency fell from 191 to 115 ms on an A100.',
  'I think the APC alone could explain most of the gain. Section 7 tests this.',
].join('\n\n');

t('yazıyla sayılar rakama çevrilir', () => {
  assert.strictEqual(spellOut('all nine thousand test items', 'en'), 'all 9000 test items');
  assert.strictEqual(spellOut('fifty papers and three seeds', 'en'), '50 papers and 3 seeds');
  assert.deepStrictEqual(numbers('61 to 71 percent', 'en'), numbers('61% to 71%', 'en'));
  assert.deepStrictEqual(numbers('9,000 items', 'en'), ['9000']);
  assert.deepStrictEqual(numbers('üç tohum ve yüzde 70', 'tr'), ['3', '70']);
});

t('anlam: aynı metin geçer', () => {
  const r = anlam(ORIG, ORIG, { lang: 'en' });
  assert.strictEqual(r.gecti, true);
  assert.strictEqual(r.uyari, 0);
});

t('anlam: humanizer bozulmaları yakalanır', () => {
  const bad = [
    'VCD needs no training. In my experience the model said yes to 6% of absent objects, 14% on the hardest split.',
    'The gate skipped 61% to 71% of questions, roughly 90% of the effort.',
    'The APC alone explains most of the gain. Section 7 tests this.',
  ].join('\n\n');
  const r = anlam(ORIG, bad, { lang: 'en' });
  const all = r.items.flatMap((x) => x.hatalar.concat(x.uyarilar)).join(' | ');
  assert.ok(/kaybolan terim\/atıf\/dosya: .*Leng et al\./.test(all), all);
  assert.ok(all.includes('kaybolan sayı: 191, 115'), all);
  assert.ok(all.includes('yeni sayı (uydurulmuş olabilir): 90'), all);
  assert.ok(all.includes('düşmüş olabilir: "Latency fell from 191 to 115 ms on an A100."'), all);
  assert.ok(all.includes('yaklaşıklık kayboldu: "about <sayı>"'), all);
  assert.ok(all.includes('çekince kayboldu (iddia güçlendi): "I think"'), all);
  assert.ok(all.includes('çekince kayboldu (iddia güçlendi): "could"'), all);
  assert.strictEqual(r.gecti, false);
});

t('anlam: atılan paragraf bulunur', () => {
  const dropped = ORIG.split('\n\n').filter((_, i) => i !== 1).join('\n\n');
  const r = anlam(ORIG, dropped, { lang: 'en' });
  const miss = r.items.find((x) => x.yeni === null);
  assert.ok(miss && miss.orijinal === 2);
});

t('fark: değişen kelime oranı', () => {
  assert.strictEqual(fark(ORIG, ORIG).toplam, 0);
  const one = ORIG.replace('needs no training', 'requires no training at all');
  const r = fark(ORIG, one);
  assert.ok(r.toplam > 0 && r.toplam < 0.15, String(r.toplam));
  assert.strictEqual(r.karar, 'iyi');
  const rewritten = 'Something else entirely.\n\nAnother text here with new words.\n\nNothing in common at all.';
  assert.strictEqual(fark(ORIG, rewritten).karar, 'fazla');
});

t('parcala: humanizer parçaları 200 kelimeyi geçmez, paragraflar korunur', () => {
  const para = (i) => `Paragraph ${i}. ` + 'This sentence has exactly eight words in it. '.repeat(6);
  const text = ['1. Heading', ...Array.from({ length: 12 }, (_, i) => para(i))].join('\n\n');
  const pieces = parcala(text, { kelime: 200 });
  assert.ok(pieces.length > 1);
  assert.ok(pieces.every((p) => p.kelime <= 200), pieces.map((p) => p.kelime).join(','));
  assert.ok(pieces[0].metin.startsWith('1. Heading\n\n'));
  const long = 'One two three four five. '.repeat(100);
  assert.ok(parcala(long, { kelime: 200 }).every((p) => p.kelime <= 200));
});

t('parcala: ZeroGPT pencereleri başlıksız ve 15000 karakter altı', () => {
  const text = Array.from({ length: 40 }, (_, i) => `${i}. Section\n\n` + 'A plain sentence for the window test. '.repeat(15)).join('\n\n');
  const pieces = parcala(text, { karakter: 15000 });
  assert.ok(pieces.length >= 2);
  assert.ok(pieces.every((p) => p.karakter <= 15000));
  assert.ok(!pieces.some((p) => /Section/.test(p.metin)));
});

t('ozet tarayıcıdaki __ozet ile aynı', () => {
  assert.deepStrictEqual(ozet('abc'), [3, 96354]);
});

t('CLI: anlam ve fark çıkış kodları', () => {
  const bin = path.join(__dirname, '..', 'bin', 'dogal-yazim.js');
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'dy-'));
  const a = path.join(dir, 'a.txt'); const b = path.join(dir, 'b.txt');
  fs.writeFileSync(a, ORIG); fs.writeFileSync(b, ORIG.replace('191', '19'));
  assert.strictEqual(spawnSync('node', [bin, 'anlam', a, a]).status, 0);
  assert.strictEqual(spawnSync('node', [bin, 'anlam', a, b]).status, 1);
  assert.strictEqual(spawnSync('node', [bin, 'fark', a, b]).status, 0);
  assert.strictEqual(spawnSync('node', [bin, 'anlam', a]).status, 2);
  assert.ok(spawnSync('node', [bin, 'akis']).stdout.toString().includes('humanizer'));
});

console.log(`\n${n} test geçti`);
