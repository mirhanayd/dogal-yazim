'use strict';

// Minimal MCP server over stdio (newline-delimited JSON-RPC 2.0), no dependencies.

const readline = require('readline');
const { kontrol, formatReport, anlam, formatAnlam, fark, formatFark, parcala, formatParcala } = require('./index');
const { readRules, readWorkflow } = require('./rules');
const pkg = require('../package.json');

const TOOLS = [
  {
    name: 'dogal_yazim_akis',
    description:
      'Return the dogal-yazim workflow that took a 38k-character report to 0% on ZeroGPT: humanizer output + minimal word-level meaning fixes + repeated ZeroGPT tests. ' +
      'Read it before making a text pass an AI detector. Key point: do not rewrite humanizer sentences yourself; every word you change raises the score.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'dogal_yazim_parcala',
    description:
      'Split a text at paragraph boundaries. Use kelime=200 to make humanizer chunks (aihumanize free limit), or karakter=15000 for ZeroGPT windows (headings dropped by default).',
    inputSchema: {
      type: 'object',
      properties: {
        metin: { type: 'string' },
        kelime: { type: 'number', description: 'Max words per piece (humanizer).' },
        karakter: { type: 'number', description: 'Max characters per piece (ZeroGPT).' },
        basliklar: { type: 'boolean', description: 'Keep heading lines.' },
      },
      required: ['metin'],
    },
  },
  {
    name: 'dogal_yazim_anlam',
    description:
      'Compare a rewritten text (humanizer output or your fixed version) with the original, paragraph by paragraph: lost or invented numbers, lost terms/citations/file paths, dropped sentences and paragraphs, changed hedges and quantifiers, negation and question changes. ' +
      'Fix only the words it points to; for dropped sentences, send the original sentence to the humanizer again instead of writing it yourself.',
    inputSchema: {
      type: 'object',
      properties: {
        orijinal: { type: 'string', description: 'The source text, paragraphs separated by blank lines.' },
        yeni: { type: 'string', description: 'The rewritten text, paragraphs separated by blank lines.' },
        dil: { type: 'string', enum: ['auto', 'en', 'tr'] },
      },
      required: ['orijinal', 'yeni'],
    },
  },
  {
    name: 'dogal_yazim_fark',
    description:
      'Share of words you changed between the raw humanizer output and your fixed version, per paragraph. Keep it at or below 15–20%: 16% gave 15.8% AI, 36% gave 74.7% AI on the same section.',
    inputSchema: {
      type: 'object',
      properties: { ham: { type: 'string', description: 'Raw humanizer output, untouched.' }, duzeltilmis: { type: 'string', description: 'Your fixed version.' } },
      required: ['ham', 'duzeltilmis'],
    },
  },
  {
    name: 'dogal_yazim_kontrol',
    description:
      'Style lint for English or Turkish (banned AI phrases, Turkish -mektedir endings, rhythm, author trace). It does NOT predict ZeroGPT: humanizer text that scores 0% usually fails it. ' +
      'Use it for drafts you write from scratch, or for a last clean-up done one change at a time with a ZeroGPT test after each.',
    inputSchema: {
      type: 'object',
      properties: {
        metin: { type: 'string', description: 'The full text to check (headings allowed, paragraphs separated by blank lines).' },
        dil: { type: 'string', enum: ['auto', 'en', 'tr'], description: 'Language. Default: auto-detect.' },
        ayrinti: { type: 'boolean', description: 'List every hit and the passing rules too.' },
      },
      required: ['metin'],
    },
  },
  {
    name: 'dogal_yazim_kurallar',
    description: 'Return the dogal-yazim style rules for English (en) or Turkish (tr).',
    inputSchema: {
      type: 'object',
      properties: { dil: { type: 'string', enum: ['en', 'tr'], description: 'Language of the rules. Default: both.' } },
    },
  },
];

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

function handle(req) {
  const { id, method, params = {} } = req;
  const isNotification = id === undefined || id === null;
  const reply = (result) => { if (!isNotification) send({ jsonrpc: '2.0', id, result }); };
  const fail = (code, message) => { if (!isNotification) send({ jsonrpc: '2.0', id, error: { code, message } }); };

  switch (method) {
    case 'initialize':
      return reply({
        protocolVersion: params.protocolVersion || '2025-06-18',
        capabilities: { tools: {} },
        serverInfo: { name: 'dogal-yazim', version: pkg.version },
        instructions: 'To make a text pass ZeroGPT: read dogal_yazim_akis first. Humanize with an external humanizer, check meaning with dogal_yazim_anlam, fix only wrong words, keep dogal_yazim_fark low, then test each ≤15k-character window on ZeroGPT 3 times.',
      });
    case 'notifications/initialized':
    case 'notifications/cancelled':
      return undefined;
    case 'ping':
      return reply({});
    case 'tools/list':
      return reply({ tools: TOOLS });
    case 'tools/call': {
      const args = params.arguments || {};
      try {
        if (params.name === 'dogal_yazim_kontrol') {
          if (typeof args.metin !== 'string' || !args.metin.trim()) {
            return reply({ isError: true, content: [{ type: 'text', text: '"metin" boş olamaz.' }] });
          }
          const report = kontrol(args.metin, { lang: args.dil || 'auto' });
          const summary = {
            gecti: report.passed, dil: report.lang, hata: report.errors, uyari: report.warnings,
            kurallar: report.results.filter((r) => !r.ok).map((r) => ({ id: r.id, seviye: r.severity, detay: r.detail, yerler: r.hits.length })),
          };
          return reply({
            content: [{ type: 'text', text: formatReport(report, { verbose: !!args.ayrinti }) }],
            structuredContent: summary,
            isError: false,
          });
        }
        const need = (...keys) => keys.find((k) => typeof args[k] !== 'string' || !args[k].trim());
        if (params.name === 'dogal_yazim_akis') return reply({ content: [{ type: 'text', text: readWorkflow() }] });
        if (params.name === 'dogal_yazim_parcala') {
          if (need('metin')) return reply({ isError: true, content: [{ type: 'text', text: '"metin" boş olamaz.' }] });
          const opts = { kelime: args.kelime, karakter: args.karakter, basliklar: args.basliklar };
          const pieces = parcala(args.metin, opts);
          return reply({ content: [{ type: 'text', text: formatParcala(pieces, opts) }], structuredContent: { parcalar: pieces }, isError: false });
        }
        if (params.name === 'dogal_yazim_anlam') {
          const miss = need('orijinal', 'yeni');
          if (miss) return reply({ isError: true, content: [{ type: 'text', text: `"${miss}" boş olamaz.` }] });
          const r = anlam(args.orijinal, args.yeni, { lang: args.dil || 'auto' });
          return reply({ content: [{ type: 'text', text: formatAnlam(r) }], structuredContent: { gecti: r.gecti, hata: r.hata, uyari: r.uyari, paragraflar: r.paragraflar }, isError: false });
        }
        if (params.name === 'dogal_yazim_fark') {
          const miss = need('ham', 'duzeltilmis');
          if (miss) return reply({ isError: true, content: [{ type: 'text', text: `"${miss}" boş olamaz.` }] });
          const r = fark(args.ham, args.duzeltilmis);
          return reply({ content: [{ type: 'text', text: formatFark(r) }], structuredContent: { toplam: r.toplam, karar: r.karar }, isError: false });
        }
        if (params.name === 'dogal_yazim_kurallar') {
          return reply({ content: [{ type: 'text', text: readRules(args.dil) }] });
        }
        return fail(-32602, `Bilinmeyen araç: ${params.name}`);
      } catch (err) {
        return reply({ isError: true, content: [{ type: 'text', text: `Hata: ${err.message}` }] });
      }
    }
    default:
      return fail(-32601, `Desteklenmeyen yöntem: ${method}`);
  }
}

function start() {
  const rl = readline.createInterface({ input: process.stdin, terminal: false });
  rl.on('line', (line) => {
    if (!line.trim()) return;
    let req;
    try { req = JSON.parse(line); } catch {
      send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Geçersiz JSON' } });
      return;
    }
    if (Array.isArray(req)) req.forEach(handle); else handle(req);
  });
}

module.exports = { start, TOOLS, handle };
