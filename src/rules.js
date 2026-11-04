'use strict';

const fs = require('fs');
const path = require('path');

function readRules(lang) {
  const dir = path.join(__dirname, '..', 'rules');
  const langs = lang === 'en' || lang === 'tr' ? [lang] : ['en', 'tr'];
  return langs.map((l) => fs.readFileSync(path.join(dir, `${l}.md`), 'utf8').trim()).join('\n\n---\n\n');
}

module.exports = { readRules };
