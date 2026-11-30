'use strict';

const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'rules');

/** Style rules for one or both languages. */
function readRules(lang) {
  const langs = lang === 'en' || lang === 'tr' ? [lang] : ['en', 'tr'];
  return langs.map((l) => fs.readFileSync(path.join(dir, `${l}.md`), 'utf8').trim()).join('\n\n---\n\n');
}

/** The humanizer + minimal-fix + ZeroGPT workflow. */
function readWorkflow() {
  return fs.readFileSync(path.join(dir, 'akis.md'), 'utf8').trim();
}

module.exports = { readRules, readWorkflow };
