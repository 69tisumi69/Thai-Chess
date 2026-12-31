// รวม src/ เป็น index.html และ fairy/ เป็น fairy-engine.js: node build.js
const fs = require('fs'), path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const w = JSON.parse(src('weights.json')), rows = [];
for (let i = 0; i < w.length; i += 32) rows.push(w.slice(i, i + 32).join(','));
const html = src('page.html')
  .replace('/*ENGINE*/', () => src('engine.js').split('if (typeof module')[0])
  .replace('/*WEIGHTS*/', () => '[' + rows.join(',\n') + ']');
fs.writeFileSync(path.join(__dirname, 'index.html'), html);
console.log('index.html', html.length, 'ตัวอักษร');

// เอนจิน Fairy-Stockfish (GPLv3) ห่อเป็นสคริปต์เดียว หน้าเกมโหลดเมื่อเล่นระดับยากขึ้นไป
const glue = fs.readFileSync(path.join(__dirname, 'fairy/fairy.js'), 'utf8'), wasm = fs.readFileSync(path.join(__dirname, 'fairy/fairy.wasm')).toString('base64');
fs.writeFileSync(path.join(__dirname, 'fairy-engine.js'), '// Fairy-Stockfish, GPLv3: https://github.com/69tisumi69/Thai-Chess/tree/main/fairy\nself.FAIRY = { js: ' + JSON.stringify(glue) + ', wasm: "' + wasm + '" };\n');
