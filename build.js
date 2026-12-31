// รวม src/ เป็น index.html ไฟล์เดียว: node build.js
const fs = require('fs'), path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const w = JSON.parse(src('weights.json')), rows = [];
for (let i = 0; i < w.length; i += 32) rows.push(w.slice(i, i + 32).join(','));
const html = src('page.html')
  .replace('/*ENGINE*/', () => src('engine.js').split('if (typeof module')[0])
  .replace('/*WEIGHTS*/', () => '[' + rows.join(',\n') + ']');
fs.writeFileSync(path.join(__dirname, 'index.html'), html);
console.log('index.html', html.length, 'ตัวอักษร');
