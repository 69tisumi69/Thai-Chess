// ตรวจตาเดินเทียบกับผลจาก Fairy-Stockfish (perft ลึก 3 ใน perft.json)
const E = require('../src/engine.js')(require('../src/weights.json'));
const all = require('./perft.json'); let bad = 0;
for (const [f, n] of all) { E.load(f); const g = E.legal().length ? E.perft(3) : 0; if (g !== n) { bad++; console.log('ไม่ตรง', f, n, g); } }
console.log(`ตรวจ ${all.length} ตำแหน่ง ไม่ตรง ${bad}`); process.exit(bad ? 1 : 0);
