#!/usr/bin/env node
'use strict';

const fs = require('fs');
const { kontrol, formatReport } = require('../src');
const { readRules } = require('../src/rules');
const pkg = require('../package.json');

const HELP = `dogal-yazim ${pkg.version} — İngilizce ve Türkçe metinler için doğal yazım denetleyicisi

Kullanım:
  dogal-yazim kontrol <dosya> [--dil en|tr|auto] [--json] [--ayrinti]
  dogal-yazim kontrol -              (metni stdin'den okur)
  dogal-yazim kurallar [--dil en|tr] (kuralları yazdırır)
  dogal-yazim mcp                    (MCP sunucusu olarak çalışır, stdio)

Eş anlamlılar: check = kontrol, rules = kurallar, --lang = --dil, --verbose = --ayrinti

Çıkış kodu: 0 = GEÇTİ, 1 = GEÇMEDİ (en az bir HATA), 2 = kullanım hatası.
Örnek: npx github:mirhanayd/dogal-yazim kontrol odev.txt --dil tr`;

function parseArgs(argv) {
  const args = { _: [], dil: 'auto', json: false, ayrinti: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dil' || a === '--lang') args.dil = argv[++i];
    else if (a.startsWith('--dil=') || a.startsWith('--lang=')) args.dil = a.split('=')[1];
    else if (a === '--json') args.json = true;
    else if (a === '--ayrinti' || a === '--verbose' || a === '-v') args.ayrinti = true;
    else if (a === '--help' || a === '-h') args.help = true;
    else if (a === '--version') args.version = true;
    else args._.push(a);
  }
  return args;
}

function readInput(file) {
  if (!file || file === '-') {
    if (process.stdin.isTTY) throw new Error('Dosya verilmedi ve stdin boş. Örnek: dogal-yazim kontrol odev.txt');
    return fs.readFileSync(0, 'utf8');
  }
  return fs.readFileSync(file, 'utf8');
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const cmd = args._[0];
  if (args.version) { console.log(pkg.version); return 0; }
  if (args.help || !cmd) { console.log(HELP); return cmd ? 0 : 2; }
  if (!['auto', 'en', 'tr'].includes(args.dil)) { console.error(`Geçersiz dil: ${args.dil} (en, tr ya da auto)`); return 2; }

  if (cmd === 'mcp') { require('../src/mcp').start(); return null; }
  if (cmd === 'kurallar' || cmd === 'rules') {
    console.log(readRules(args.dil === 'auto' ? undefined : args.dil));
    return 0;
  }
  if (cmd === 'kontrol' || cmd === 'check') {
    let text;
    try { text = readInput(args._[1]); } catch (e) { console.error(e.message); return 2; }
    const report = kontrol(text, { lang: args.dil });
    if (args.json) console.log(JSON.stringify(report, null, 2));
    else console.log(formatReport(report, { verbose: args.ayrinti }));
    return report.passed ? 0 : 1;
  }
  console.error(`Bilinmeyen komut: ${cmd}\n\n${HELP}`);
  return 2;
}

const code = main();
if (code !== null) process.exitCode = code;
