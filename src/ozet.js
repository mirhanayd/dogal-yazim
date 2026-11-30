'use strict';

// Same fingerprint as __ozet() in tools/zerogpt-tarayici.js: proves the text tested on
// ZeroGPT is the text you deliver. [UTF-16 length, 31-hash over code points]
function ozet(text) {
  let x = 0;
  for (const c of text) x = (x * 31 + c.codePointAt(0)) >>> 0;
  return [text.length, x];
}

module.exports = { ozet };
