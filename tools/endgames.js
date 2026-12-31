// คัดโจทย์ฝึกไล่จน: สุ่มตำแหน่ง แล้วให้เอนจินเล่นทั้งสองฝ่าย เก็บเฉพาะที่ขาวรุกจนได้ก่อนครบศักดิ์อย่างน้อย 2 ตา
// node tools/endgames.js  → src/endgames.json
const E = require('../src/engine.js')(require('../src/weights.json')), F = require('../fairy/fairy.js'), fs = require('fs');
const uci = m => { const q = s => 'abcdefgh'[s & 7] + ((s >> 3) + 1); return q(m & 63) + q(m >> 6 & 63) + (m >> 16 ? 'm' : ''); };
const SETS = [['rm', 'RM'], ['r', 'R'], ['sm', 'SM'], ['ss', 'SS'], ['mmm', 'MMM']], NEED = 12;
(async () => {
  const o = [], X = await F({ wasmBinary: fs.readFileSync(__dirname + '/../fairy/fairy.wasm'), print: l => o.push(l), printErr() {} }); X._fs_init();
  const c = s => { o.length = 0; X.ccall('fs_cmd', null, ['string'], [s]); return o.slice(); }; c('uci'); c('setoption name UCI_Variant value makruk');
  const out = {};
  for (const [id, pcs] of SETS) {
    const got = []; let tried = 0; const t = Date.now();
    while (got.length < NEED && Date.now() - t < 80000) {
      const sq = new Set(); while (sq.size < pcs.length + 2) sq.add(Math.random() * 64 | 0);
      const b = Array(64).fill(''); [...sq].forEach((s, i) => b[s] = 'Kk' [i] || pcs[i - 2]);
      let f = ''; for (let r = 7; r >= 0; r--) { let e = 0; for (let x = 0; x < 8; x++) { const p = b[r * 8 + x]; if (!p) e++; else { if (e) f += e; e = 0; f += p; } } if (e) f += e; if (r) f += '/'; } f += ' w';
      E.load(f); const [wk, bk] = E.kings; if (Math.max(Math.abs((wk >> 3) - (bk >> 3)), Math.abs((wk & 7) - (bk & 7))) < 2 || E.inCheckSide(1) || !E.legal().length) continue;
      tried++; c('ucinewgame'); let cs = E.updateCount(null, 1), res = 0; const mv = [];
      while (mv.length < 140) {
        const L = E.legal(); if (!L.length) { res = E.inCheck() && E.turn === 1; break; } if (cs.n > cs.limit - 2 || E.repeats() >= 3 || E.insufficient() || E.counts[0] < pcs.length + 1) break;
        c('position fen ' + f + ' - - 0 1' + (mv.length ? ' moves ' + mv.join(' ') : '')); const u = c('go movetime ' + (E.turn ? 40 : 60)).find(l => l.startsWith('bestmove')).split(' ')[1], m = L.find(x => uci(x) === u);
        mv.push(u); const s = E.turn; E.make(m); cs = E.updateCount(cs, s);
      }
      if (res && mv.length >= 7) got.push([f, (mv.length + 1) / 2]);
    }
    got.sort((a, b) => a[1] - b[1]); out[id] = got; console.log(id, got.length, 'จาก', tried, 'ตา', got.map(x => x[1]).join(' '));
  }
  fs.writeFileSync(__dirname + '/../src/endgames.json', JSON.stringify(out).replace(/\],\[/g, '],\n['));
})();
