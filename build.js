// รวม src/ เป็น index.html และ fairy/ เป็น fairy-engine.js: node build.js
const fs = require('fs'), path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const w = JSON.parse(src('weights.json')), rows = [];
for (let i = 0; i < w.length; i += 32) rows.push(w.slice(i, i + 32).join(','));
const crypto = require('crypto'), hash = (...x) => { const h = crypto.createHash('sha256'); x.forEach(y => h.update(y)); return h.digest('hex').slice(0, 10); };
// เอนจิน Fairy-Stockfish (GPLv3) ห่อเป็นสคริปต์เดียว หน้าเกมโหลดเมื่อเล่นระดับยากขึ้นไป
const glue = fs.readFileSync(path.join(__dirname, 'fairy/fairy.js'), 'utf8'), wasm = fs.readFileSync(path.join(__dirname, 'fairy/fairy.wasm')).toString('base64');
const engine = '// Fairy-Stockfish, GPLv3: https://github.com/69tisumi69/Thai-Chess/tree/main/fairy\nself.FAIRY = { js: ' + JSON.stringify(glue) + ', wasm: "' + wasm + '" };\n';
fs.writeFileSync(path.join(__dirname, 'fairy-engine.js'), engine);

const html = src('page.html')
  .replace('/*FAIRYV*/', hash(engine))
  .replace('/*ENGINE*/', () => src('engine.js').split('if (typeof module')[0])
  .replace('/*ENDGAMES*/', () => src('endgames.json'))
  .replace('/*WEIGHTS*/', () => '[' + rows.join(',\n') + ']');
fs.writeFileSync(path.join(__dirname, 'index.html'), html);
console.log('index.html', html.length, 'ตัวอักษร');

// service worker: เวอร์ชันเปลี่ยนตามเนื้อไฟล์ ผู้เล่นจึงได้ของใหม่ทุกครั้งที่ push
const files = ['manifest.json', ...['fonts', 'icons'].flatMap(d => fs.readdirSync(path.join(__dirname, d)).filter(f => /\.(woff2|svg|png)$/.test(f) && f !== 'thumb.png').sort().map(f => d + '/' + f))];
const sw = src('sw.js').replace('/*FILES*/', () => JSON.stringify(['./', 'fairy-engine.js?v=' + hash(engine), ...files]));
fs.writeFileSync(path.join(__dirname, 'sw.js'), sw.replace('/*HASH*/', hash(html, engine, sw, ...files.map(f => fs.readFileSync(path.join(__dirname, f))))));
