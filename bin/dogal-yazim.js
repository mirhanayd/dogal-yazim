#!/usr/bin/env node
'use strict';

const fs = require('fs');
const { kontrol, formatReport, anlam, formatAnlam, fark, formatFark, parcala, formatParcala, ozet } = require('../src');
const { readRules, readWorkflow } = require('../src/rules');
const pkg = require('../package.json');

const HELP = `dogal-yazim ${pkg.version} — humanizer çıktısını anlamı bozmadan ZeroGPT'de %0'a taşımak için araçlar (İngilizce, Türkçe)

İş akışı (ayrıntı: dogal-yazim akis):
  1. dogal-yazim parcala orijinal.txt --kelime 200      humanizer için ≤200 kelimelik parçalar
  2. humanizer çıktısını ham.txt'ye kaydet, kopyasını duzeltilmis.txt yap
  3. dogal-yazim anlam orijinal.txt ham.txt              bozulan sayı, terim, atıf, cümle, çekince
  4. duzeltilmis.txt'de yalnızca yanlış kelimeleri düzelt
  5. dogal-yazim fark ham.txt duzeltilmis.txt            ne kadar dokundun (hedef ≤%15–20)
  6. dogal-yazim parcala duzeltilmis.txt --karakter 15000  ZeroGPT pencereleri; her birini 3 kez test et

Komutlar:
  akis                                    iş akışını ve bilinen tuzakları yazdırır
  anlam <orijinal> <yeni> [--dil en|tr]   anlam kontrolü (çıkış 1 = anlam hatası var)
  fark <ham> <duzeltilmis>                değişen kelime oranı (çıkış 1 = %25'ten fazla)
  parcala <dosya> [--kelime N | --karakter N] [--basliklar]
  ozet <dosya>                            ZeroGPT sekmesindeki __ozet() ile aynı parmak izi
  kontrol <dosya> [--dil en|tr|auto]      stil kuralları (dedektörü tahmin etmez)
  kurallar [--dil en|tr]                  stil kurallarını yazdırır
  mcp                                     MCP sunucusu (stdio)

Seçenekler: --json, --ayrinti (-v). Dosya yerine "-" stdin demektir.
Eş anlamlılar: check=kontrol, rules=kurallar, workflow=akis, meaning=anlam, diff=fark, split=parcala, fingerprint=ozet, --lang=--dil
Örnek: npx -y github:mirhanayd/dogal-yazim anlam orijinal.txt ham.txt`;

const ALIAS = { check: 'kontrol', rules: 'kurallar', workflow: 'akis', meaning: 'anlam', diff: 'fark', split: 'parcala', fingerprint: 'ozet' };

function parseArgs(argv) {
  const args = { _: [], dil: 'auto', json: false, ayrinti: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dil' || a === '--lang') args.dil = argv[++i];
    else if (a.startsWith('--dil=') || a.startsWith('--lang=')) args.dil = a.split('=')[1];
    else if (a === '--kelime' || a === '--words') args.kelime = Number(argv[++i]);
    else if (a === '--karakter' || a === '--chars') args.karakter = Number(argv[++i]);
    else if (a === '--basliklar' || a === '--headings') args.basliklar = true;
    else if (a === '--json') args.json = true;
    else if (a === '--ayrinti' || a === '--verbose' || a === '-v') args.ayrinti = true;
    else if (a === '--help' || a === '-h') args.help = true;
    else if (a === '--version') args.version = true;
    else args._.push(a);
  }
  return args;
}

function readInput(file) {
  if (!file) throw new Error('Dosya verilmedi.');
  if (file === '-') {
    if (process.stdin.isTTY) throw new Error('stdin boş.');
    return fs.readFileSync(0, 'utf8');
  }
  return fs.readFileSync(file, 'utf8');
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const cmd = ALIAS[args._[0]] || args._[0];
  if (args.version) { console.log(pkg.version); return 0; }
  if (args.help || !cmd) { console.log(HELP); return cmd ? 0 : 2; }
  if (!['auto', 'en', 'tr'].includes(args.dil)) { console.error(`Geçersiz dil: ${args.dil} (en, tr ya da auto)`); return 2; }
  const print = (obj, text) => console.log(args.json ? JSON.stringify(obj, null, 2) : text);

  try {
    switch (cmd) {
      case 'mcp': require('../src/mcp').start(); return null;
      case 'kurallar': console.log(readRules(args.dil === 'auto' ? undefined : args.dil)); return 0;
      case 'akis': console.log(readWorkflow()); return 0;
      case 'kontrol': {
        const report = kontrol(readInput(args._[1]), { lang: args.dil });
        print(report, formatReport(report, { verbose: args.ayrinti }));
        return report.passed ? 0 : 1;
      }
      case 'anlam': {
        if (args._.length < 3) throw new Error('Kullanım: dogal-yazim anlam <orijinal> <yeni>');
        const r = anlam(readInput(args._[1]), readInput(args._[2]), { lang: args.dil });
        print(r, formatAnlam(r));
        return r.gecti ? 0 : 1;
      }
      case 'fark': {
        if (args._.length < 3) throw new Error('Kullanım: dogal-yazim fark <ham> <duzeltilmis>');
        const r = fark(readInput(args._[1]), readInput(args._[2]));
        print(r, formatFark(r));
        return r.karar === 'fazla' ? 1 : 0;
      }
      case 'parcala': {
        const opts = { kelime: args.kelime, karakter: args.karakter, basliklar: args.basliklar };
        if ((opts.kelime !== undefined && !(opts.kelime > 0)) || (opts.karakter !== undefined && !(opts.karakter > 0))) throw new Error('--kelime ve --karakter pozitif sayı olmalı');
        const pieces = parcala(readInput(args._[1]), opts);
        print(pieces, formatParcala(pieces, opts));
        return 0;
      }
      case 'ozet': {
        const [len, hash] = ozet(readInput(args._[1]).replace(/\r\n?/g, '\n').replace(/\n+$/, ''));
        print({ uzunluk: len, ozet: hash }, `${len} ${hash}`);
        return 0;
      }
      default:
        console.error(`Bilinmeyen komut: ${args._[0]}\n\n${HELP}`);
        return 2;
    }
  } catch (e) {
    console.error(e.message);
    return 2;
  }
}

const code = main();
if (code !== null) process.exitCode = code;
