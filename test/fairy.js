// เอนจิน WebAssembly ต้องเดินถูกกติกาและไล่จนทันศักดิ์หมาก
const E = require('../src/engine.js')(require('../src/weights.json')), F = require('../fairy/fairy.js'), fs = require('fs');
const uci = m => { const q = s => 'abcdefgh'[s & 7] + ((s >> 3) + 1); return q(m & 63) + q(m >> 6 & 63) + (m >> 16 ? 'm' : ''); };
(async () => {
  const o = [], M = await F({ wasmBinary: fs.readFileSync(__dirname + '/../fairy/fairy.wasm'), print: l => o.push(l), printErr: () => {} }); M._fs_init();
  const c = s => { o.length = 0; M.ccall('fs_cmd', null, ['string'], [s]); return o.slice(); }; c('uci'); c('setoption name UCI_Variant value makruk');
  let bad = 0;
  for (const [n, f] of [['เรือเดียว', '3k4/8/8/8/8/8/8/K6R w'], ['เรือคู่', '3k4/8/8/8/8/8/8/K5RR w'], ['เรือ+เม็ด', '3k4/8/8/8/8/8/8/K5MR w'], ['โคน+เม็ด', '3k4/8/8/8/8/8/8/K5SM w'], ['เล่นเต็มเกม', E.START]]) {
    c('ucinewgame'); E.load(f); let cs = f === E.START ? null : E.updateCount(null, 1), res = ''; const mv = [];
    while (mv.length < 400) {
      const L = E.legal(); if (!L.length) { res = E.inCheck() ? 'รุกจน' : 'อับ'; break; } if (cs && cs.n > cs.limit) { res = 'นับครบ'; break; } if (E.repeats() >= 3) { res = 'ซ้ำ'; break; } if (E.insufficient()) { res = 'หมากไม่พอ'; break; }
      c('position fen ' + f.replace(' w', ' w - - 0 1') + (mv.length ? ' moves ' + mv.join(' ') : '')); const b = c('go movetime 150').find(l => l.startsWith('bestmove')).split(' ')[1], m = L.find(x => uci(x) === b);
      if (m === undefined) { res = 'เดินผิดกติกา ' + b; bad++; break; } mv.push(b); const s = E.turn; E.make(m); cs = E.updateCount(cs, s);
    }
    console.log(n, res, mv.length, 'ตาย่อย', cs ? `นับ ${cs.n}/${cs.limit}` : '');
  }
  process.exit(bad ? 1 : 0);
})();
