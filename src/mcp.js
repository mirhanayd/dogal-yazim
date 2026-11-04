'use strict';

// Minimal MCP server over stdio (newline-delimited JSON-RPC 2.0), no dependencies.

const readline = require('readline');
const { kontrol, formatReport } = require('./index');
const { readRules } = require('./rules');
const pkg = require('../package.json');

const TOOLS = [
  {
    name: 'dogal_yazim_kontrol',
    description:
      'Check an English or Turkish text against the dogal-yazim rules (sentence rhythm, banned AI phrases, Turkish -mektedir endings, author trace, bare statistics). ' +
      'Returns a report in Turkish listing every failing rule (HATA = must fix, UYARI = should fix) with paragraph, line and the sentence. ' +
      'Call it on every draft and rewrite until the result says GEÇTİ.',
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
    description: 'Return the dogal-yazim writing rules for English (en) or Turkish (tr). Read them before writing.',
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
        instructions: 'Read dogal_yazim_kurallar once, write the text, then run dogal_yazim_kontrol and fix every HATA until the report says GEÇTİ.',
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
