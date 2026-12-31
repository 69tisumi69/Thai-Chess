// ===== เอนจินหมากรุกไทย (กติกา + การค้นหา) =====
// ตา 0..63 = แถว*8+คอลัมน์ (ก๑ = 0), ฝ่าย 0 = ขาว 1 = ดำ
// ตัวหมาก 1 เบี้ย 2 เม็ด 3 โคน 4 ม้า 5 เรือ 6 ขุน, ฝ่ายดำบวก 8
function MakrukEngine(weights) {
  const P = 1, M = 2, S = 3, N = 4, R = 5, K = 6;
  const START = 'rnsmksnr/8/pppppppp/8/8/PPPPPPPP/8/RNSKMSNR w';
  const LET = '.PMSNRK';
  const MATE = 30000, MATEB = 29000, INF = 32000, MAXPLY = 100;
  // ---------- ตารางล่วงหน้า ----------
  const bd = new Int8Array(65);
  const NMAX = 9;
  const leap = {};                       // leap[ชนิด*2+ฝ่าย] = รายการตาเดิน ปิดท้ายด้วย -1
  function mk(ds) {
    const t = new Int8Array(64 * NMAX).fill(-1);
    for (let s = 0; s < 64; s++) {
      let n = 0;
      for (const [dr, df] of ds) {
        const r = (s >> 3) + dr, f = (s & 7) + df;
        if (r >= 0 && r < 8 && f >= 0 && f < 8) t[s * NMAX + n++] = r * 8 + f;
      }
    }
    return t;
  }
  const diag = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const TM = mk(diag), TS = [mk([...diag, [1, 0]]), mk([...diag, [-1, 0]])];
  const TN = mk([[2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [1, -2], [-1, 2], [-1, -2]]);
  const TK = mk([...diag, [1, 0], [-1, 0], [0, 1], [0, -1]]);
  const tblOf = [null, null, TM, null, TN, null, TK];
  const RAY = new Int8Array(64 * 4 * 8).fill(-1);
  for (let s = 0; s < 64; s++) [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, df], d) => {
    let r = (s >> 3) + dr, f = (s & 7) + df, n = 0;
    while (r >= 0 && r < 8 && f >= 0 && f < 8) { RAY[(s * 4 + d) * 8 + n++] = r * 8 + f; r += dr; f += df; }
  });
  // ตาที่เบี้ยฝ่าย c ยืนแล้วกินมาถึงตานี้ได้ (64 = ไม่มี)
  const PF = [new Int8Array(128).fill(64), new Int8Array(128).fill(64)];
  for (let s = 0; s < 64; s++) for (let c = 0; c < 2; c++) {
    const r = (s >> 3) + (c ? 1 : -1), f = s & 7;
    if (r >= 0 && r < 8) { if (f > 0) PF[c][s * 2] = r * 8 + f - 1; if (f < 7) PF[c][s * 2 + 1] = r * 8 + f + 1; }
  }
  const DIST = new Int8Array(4096);
  for (let a = 0; a < 64; a++) for (let b = 0; b < 64; b++)
    DIST[a * 64 + b] = Math.max(Math.abs((a >> 3) - (b >> 3)), Math.abs((a & 7) - (b & 7)));
  let seed = 0x1a2b3c4d;
  const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; };
  const Z1 = new Int32Array(16 * 64), Z2 = new Int32Array(16 * 64);
  for (let i = 0; i < 1024; i++) { Z1[i] = rnd(); Z2[i] = rnd(); }
  const ZS1 = rnd(), ZS2 = rnd();

  // ---------- น้ำหนักประเมินตำแหน่ง ----------
  const NX = 32, NF = 192 + NX, X = 192;
  const WM = new Float64Array(NF), WE = new Float64Array(NF);
  const PM = new Int32Array(16 * 64), PE = new Int32Array(16 * 64);
  const PH = [0, 0, 1, 2, 2, 4, 0], PHMAX = 34;
  const VAL = [0, 90, 190, 270, 350, 560, 10000];
  function setWeights(w) {
    for (let i = 0; i < NF; i++) { WM[i] = w[i]; WE[i] = w[NF + i]; }
    for (let t = 1; t <= 6; t++) for (let s = 0; s < 64; s++) {
      const f = s & 7, i = (t - 1) * 32 + (s >> 3) * 4 + (f < 4 ? f : 7 - f);
      PM[t * 64 + s] = WM[i]; PE[t * 64 + s] = WE[i];
      const b = (t + 8) * 64 + (s ^ 56);
      PM[b] = -WM[i]; PE[b] = -WE[i];
    }
  }
  function defaultWeights() {
    const w = new Array(NF * 2).fill(0);
    for (let t = 1; t < 6; t++) for (let s = 0; s < 32; s++) {
      const r = s >> 2, f = s & 3, c = f * 4 + (3 - Math.abs(r - 3.5)) * 4 - 8;
      w[(t - 1) * 32 + s] = w[NF + (t - 1) * 32 + s] = VAL[t] + (t == 5 ? 0 : c);
    }
    w[X] = w[NF + X] = 4; w[X + 1] = w[NF + X + 1] = 4;
    return w;
  }
  setWeights(weights || defaultWeights());

  // ---------- สถานะกระดาน ----------
  const pl = new Int8Array(32), pi = new Int8Array(65), cnt = [0, 0], ks = [0, 0];
  let stm = 0, k1 = 0, k2 = 0, mg = 0, eg = 0, ph = 0, npawn = 0;
  let hp = 0;
  const HN = 2048;
  const H1 = new Int32Array(HN), H2 = new Int32Array(HN), HI = new Int16Array(HN), HM = new Int32Array(HN);
  let irr = 0;                                      // จำนวนตาตั้งแต่กิน/เดินเบี้ยล่าสุด

  function put(p, s) {
    const c = p >> 3, i = c * 16 + cnt[c]++;
    bd[s] = p; pl[i] = s; pi[s] = i;
    const z = p * 64 + s; k1 ^= Z1[z]; k2 ^= Z2[z]; mg += PM[z]; eg += PE[z]; ph += PH[p & 7];
    if ((p & 7) === K) ks[c] = s; else if ((p & 7) === P) npawn++;
  }
  function take(s) {
    const p = bd[s], c = p >> 3, i = pi[s], last = c * 16 + --cnt[c], ls = pl[last];
    pl[i] = ls; pi[ls] = i; bd[s] = 0;
    const z = p * 64 + s; k1 ^= Z1[z]; k2 ^= Z2[z]; mg -= PM[z]; eg -= PE[z]; ph -= PH[p & 7];
    if ((p & 7) === P) npawn--;
  }
  function slide(a, b) {
    const p = bd[a], i = pi[a], za = p * 64 + a, zb = p * 64 + b;
    bd[a] = 0; bd[b] = p; pl[i] = b; pi[b] = i;
    k1 ^= Z1[za] ^ Z1[zb]; k2 ^= Z2[za] ^ Z2[zb];
    mg += PM[zb] - PM[za]; eg += PE[zb] - PE[za];
    if ((p & 7) === K) ks[p >> 3] = b;
  }
  function load(fen) {
    bd.fill(0); cnt[0] = cnt[1] = 0; k1 = k2 = mg = eg = ph = npawn = hp = irr = 0;
    const [b, t] = fen.split(' ');
    b.split('/').forEach((row, i) => {
      let f = 0;
      for (const ch of row) {
        if (ch >= '1' && ch <= '8') f += +ch;
        else if (ch !== '~') { const u = ch.toUpperCase(); put(LET.indexOf(u) + (ch === u ? 0 : 8), (7 - i) * 8 + f++); }
      }
    });
    stm = t === 'b' ? 1 : 0;
    if (stm) { k1 ^= ZS1; k2 ^= ZS2; }
  }
  function fen() {
    let o = '';
    for (let r = 7; r >= 0; r--) {
      let e = 0;
      for (let f = 0; f < 8; f++) {
        const p = bd[r * 8 + f];
        if (!p) e++; else { if (e) o += e; e = 0; const c = LET[p & 7]; o += p > 8 ? c.toLowerCase() : c; }
      }
      if (e) o += e; if (r) o += '/';
    }
    return o + (stm ? ' b' : ' w');
  }
  // ตาเดิน: from | to<<6 | cap<<12 | promo<<16
  function make(m) {
    const a = m & 63, b = (m >> 6) & 63, cap = (m >> 12) & 15;
    H1[hp] = k1; H2[hp] = k2; HI[hp] = irr; HM[hp++] = m;
    irr = cap || (bd[a] & 7) === P ? 0 : irr + 1;
    if (cap) take(b);
    if (m >> 16) { take(a); put(M + stm * 8, b); } else slide(a, b);
    stm ^= 1; k1 ^= ZS1; k2 ^= ZS2;
  }
  function unmake() {
    const m = HM[--hp], a = m & 63, b = (m >> 6) & 63, cap = (m >> 12) & 15;
    stm ^= 1;
    if (m >> 16) { take(b); put(P + stm * 8, a); } else slide(b, a);
    if (cap) put(cap, b);
    k1 = H1[hp]; k2 = H2[hp]; irr = HI[hp];
  }
  function attacked(s, by) {
    const o = by * 8, F = PF[by];
    if (bd[F[s * 2]] === P + o || bd[F[s * 2 + 1]] === P + o) return true;
    let i, t, q;
    for (i = s * NMAX; (t = TN[i]) >= 0; i++) if (bd[t] === N + o) return true;
    const Ts = TS[by ^ 1];
    for (i = s * NMAX; (t = Ts[i]) >= 0; i++) if (bd[t] === S + o) return true;
    for (i = s * NMAX; (t = TM[i]) >= 0; i++) if (bd[t] === M + o) return true;
    if (DIST[s * 64 + ks[by]] === 1) return true;
    for (let d = 0; d < 4; d++)
      for (i = (s * 4 + d) * 8; i < (s * 4 + d) * 8 + 8 && (t = RAY[i]) >= 0; i++)
        if ((q = bd[t])) { if (q === R + o) return true; break; }
    return false;
  }
  const inCheck = () => attacked(ks[stm], stm ^ 1);

  function gen(out, n, capsOnly) {
    const c = stm, o = c * 8, up = c ? -8 : 8, pr = c ? 2 : 5;
    for (let j = c * 16, e = j + cnt[c]; j < e; j++) {
      const s = pl[j], t = bd[s] & 7;
      let q, d, i;
      if (t === P) {
        d = s + up;
        const f = s & 7, pf = (d >> 3) === pr ? 65536 : 0;
        if (d >= 0 && d < 64) {
          if (!bd[d] && (!capsOnly || pf)) out[n++] = s | d << 6 | pf;
          if (f > 0 && (q = bd[d - 1]) && q >> 3 !== c) out[n++] = s | (d - 1) << 6 | q << 12 | pf;
          if (f < 7 && (q = bd[d + 1]) && q >> 3 !== c) out[n++] = s | (d + 1) << 6 | q << 12 | pf;
        }
      } else if (t === R) {
        for (let x = 0; x < 4; x++)
          for (i = (s * 4 + x) * 8, d = i + 8; i < d && RAY[i] >= 0; i++) {
            const b = RAY[i]; q = bd[b];
            if (!q) { if (!capsOnly) out[n++] = s | b << 6; }
            else { if (q >> 3 !== c) out[n++] = s | b << 6 | q << 12; break; }
          }
      } else {
        const T = t === S ? TS[c] : tblOf[t];
        for (i = s * NMAX; (d = T[i]) >= 0; i++) {
          q = bd[d];
          if (!q) { if (!capsOnly) out[n++] = s | d << 6; }
          else if (q >> 3 !== c) out[n++] = s | d << 6 | q << 12;
        }
      }
    }
    return n;
  }
  function legal() {
    const o = [], n = gen(o, 0, false), r = [];
    for (let i = 0; i < n; i++) { make(o[i]); if (!attacked(ks[stm ^ 1], stm)) r.push(o[i]); unmake(); }
    return r;
  }
  function perft(d) {
    const l = legal(); if (d === 1) return l.length;
    let n = 0; for (const m of l) { make(m); n += perft(d - 1); unmake(); } return n;
  }

  // ---------- แลกหมาก (SEE) ----------
  function least(s, by) {
    const o = by * 8, F = PF[by]; let i, t, q;
    if (bd[F[s * 2]] === P + o) return F[s * 2];
    if (bd[F[s * 2 + 1]] === P + o) return F[s * 2 + 1];
    for (i = s * NMAX; (t = TM[i]) >= 0; i++) if (bd[t] === M + o) return t;
    const Ts = TS[by ^ 1];
    for (i = s * NMAX; (t = Ts[i]) >= 0; i++) if (bd[t] === S + o) return t;
    for (i = s * NMAX; (t = TN[i]) >= 0; i++) if (bd[t] === N + o) return t;
    for (let d = 0; d < 4; d++)
      for (i = (s * 4 + d) * 8, q = i + 8; i < q && (t = RAY[i]) >= 0; i++)
        if (bd[t]) { if (bd[t] === R + o) return t; break; }
    if (DIST[s * 64 + ks[by]] === 1 && bd[ks[by]] === K + o) return ks[by];
    return -1;
  }
  const gain = new Int32Array(34), ssq = new Int8Array(34), spc = new Int8Array(34);
  function see(m) {
    let a = m & 63, d = 0, side = stm; const b = (m >> 6) & 63, orig = bd[b];
    gain[0] = VAL[(m >> 12) & 7] + (m >> 16 ? VAL[M] - VAL[P] : 0);
    let on = m >> 16 ? VAL[M] : VAL[bd[a] & 7], n = 0;
    while (a >= 0) {
      ssq[n] = a; spc[n++] = bd[a]; bd[a] = 0;
      side ^= 1; a = least(b, side);
      if (a < 0) break;
      if ((bd[a] & 7) === K) { const p = bd[a]; bd[a] = 0; const x = least(b, side ^ 1); bd[a] = p; if (x >= 0) break; }
      d++; gain[d] = on - gain[d - 1]; on = VAL[bd[a] & 7];
    }
    while (n--) bd[ssq[n]] = spc[n];
    bd[b] = orig;
    while (d) { gain[d - 1] = -Math.max(-gain[d - 1], gain[d]); d--; }
    return gain[0];
  }

  // ---------- ประเมินตำแหน่ง ----------
  function evalWhite() {
    let mgs = mg, egs = eg;
    for (let c = 0; c < 2; c++) {
      const sg = c ? -1 : 1, o = c * 8, x = 8 - o, ek = ks[c ^ 1] * 64, mk_ = ks[c] * 64, up = c ? -8 : 8;
      const own = PF[c], opp = PF[c ^ 1], op = P + o, xp = P + x;
      let ka = 0;
      for (let j = c * 16, e = j + cnt[c]; j < e; j++) {
        const s = pl[j], t = bd[s] & 7, f = s & 7;
        let i, d, q, mob = 0, ring = 0;
        if (t === P) {
          if (bd[own[s * 2]] === op || bd[own[s * 2 + 1]] === op) { mgs += sg * WM[X + 15]; egs += sg * WE[X + 15]; }
          if (f < 7 && bd[s + 1] === op) { mgs += sg * WM[X + 16]; egs += sg * WE[X + 16]; }
          q = bd[s + up];
          if (q && q >> 3 !== c) { mgs += sg * WM[X + 18]; egs += sg * WE[X + 18]; }
          if (DIST[mk_ + s] <= 1) { mgs += sg * WM[X + 22]; egs += sg * WE[X + 22]; }
          let near = 0, foe = 0;
          for (d = s + up; d >= 0 && d < 64; d += up) {
            if (bd[d] === xp || (f > 0 && bd[d - 1] === xp) || (f < 7 && bd[d + 1] === xp)) { foe = 1; break; }
          }
          if (!foe) { mgs += sg * WM[X + 30]; egs += sg * WE[X + 30]; }
          for (d = f; d < 64; d += 8) if ((f > 0 && bd[d - 1] === op) || (f < 7 && bd[d + 1] === op)) { near = 1; break; }
          if (!near) { mgs += sg * WM[X + 17]; egs += sg * WE[X + 17]; }
          continue;
        }
        if (t === K) continue;
        const pro = bd[own[s * 2]] === op || bd[own[s * 2 + 1]] === op;
        const hit = bd[opp[s * 2]] === xp || bd[opp[s * 2 + 1]] === xp;
        if (t === R) {
          for (let y = 0; y < 4; y++)
            for (i = (s * 4 + y) * 8, d = i + 8; i < d && RAY[i] >= 0; i++) {
              const b = RAY[i]; if (DIST[ek + b] <= 1) ring++;
              if (bd[b]) break; mob++;
            }
          mgs += sg * mob * WM[X]; egs += sg * mob * WE[X];
          let a = 0, z = 0;
          for (d = f; d < 64; d += 8) { if (bd[d] === op) a = 1; else if (bd[d] === xp) z = 1; }
          if (!a) { mgs += sg * WM[X + 20]; egs += sg * WE[X + 20]; if (!z) { mgs += sg * WM[X + 21]; egs += sg * WE[X + 21]; } }
          if (hit) { mgs += sg * WM[X + 7]; egs += sg * WE[X + 7]; }
          mgs += sg * ring * WM[X + 11]; egs += sg * ring * WE[X + 11];
          mgs += sg * DIST[ek + s] * WM[X + 26]; egs += sg * DIST[ek + s] * WE[X + 26];
          ka += ring * 2;
        } else {
          const T = t === S ? TS[c] : t === N ? TN : TM;
          for (i = s * NMAX; (d = T[i]) >= 0; i++) {
            if (DIST[ek + d] <= 1) ring++;
            q = bd[d];
            if ((!q || q >> 3 !== c) && bd[opp[d * 2]] !== xp && bd[opp[d * 2 + 1]] !== xp) mob++;
            if (q === R + x && t !== R) { mgs += sg * WM[X + 29]; egs += sg * WE[X + 29]; }
          }
          const y = t === N ? 0 : t === S ? 1 : 2;
          mgs += sg * mob * WM[X + 1 + y]; egs += sg * mob * WE[X + 1 + y];
          if (pro) { mgs += sg * WM[X + 4 + y]; egs += sg * WE[X + 4 + y]; }
          if (hit) { mgs += sg * WM[X + 8 + y]; egs += sg * WE[X + 8 + y]; }
          mgs += sg * ring * WM[X + 12 + y]; egs += sg * ring * WE[X + 12 + y];
          mgs += sg * DIST[ek + s] * WM[X + 23 + y]; egs += sg * DIST[ek + s] * WE[X + 23 + y];
          ka += ring;
        }
      }
      const kq = ka * ka / 4;
      mgs += sg * kq * WM[X + 28]; egs += sg * kq * WE[X + 28];
    }
    const t = stm ? -1 : 1;
    mgs += t * WM[X + 27]; egs += t * WE[X + 27];
    const p = ph > PHMAX ? PHMAX : ph;
    return (mgs * p + egs * (PHMAX - p)) / PHMAX;
  }
  const edge = s => { const r = s >> 3, f = s & 7; return Math.max(3 - r, r - 4, 0) + Math.max(3 - f, f - 4, 0); };
  // ค่าความยากในการไล่จน สรุปจากตารางปลายกระดานที่คำนวณครบทุกตำแหน่ง:
  // ฝ่ายที่มีโคนต้องต้อนขุนไปขอบบนฝั่งตรงข้าม ส่วนเรือไล่จนได้ทุกขอบ
  const RC = [27, 28, 27, 25, 20, 14, 7, 0], FC = [0, 2, 5, 6, 6, 5, 2, 0];
  function bareEval(c) {                              // ฝ่าย c เหลือขุนตัวเดียว
    const w = c ^ 1, k = ks[c], n = [0, 0, 0, 0, 0, 0, 0]; let v = 0, near = 0;
    for (let j = w * 16, e = j + cnt[w]; j < e; j++) {
      const s = pl[j], t = bd[s] & 7; n[t]++; if (t === K) continue;
      v += VAL[t]; near += (7 - DIST[k * 64 + s]) * (t === R ? 1 : 5);
    }
    const o = cnt[w] - 2;                             // จำนวนตัวช่วยนอกจากตัวแรก
    const win = n[R] || n[P] && (o || n[P] > 1) || n[S] && o || o >= 2;
    const push = n[S] && !n[R] ? 4 * (33 - RC[w ? 7 - (k >> 3) : k >> 3] - FC[k & 7]) + 20 : edge(k) * 45;
    return (win ? 1200 : 40) + v * (win ? 1 : 0.2) + push + (7 - DIST[k * 64 + ks[w]]) * 14 + near;
  }
  function insufficient() {
    if (cnt[0] + cnt[1] === 2) return true;
    if (cnt[0] + cnt[1] === 3) for (let c = 0; c < 2; c++) if (cnt[c] === 2)
      for (let j = c * 16; j < c * 16 + 2; j++) if ((bd[pl[j]] & 7) === M) return true;
    return false;
  }
  const ec1 = new Int32Array(65536), ec2 = new Int32Array(65536), ecv = new Int32Array(65536);
  function evaluate() {
    if (cnt[0] === 1 || cnt[1] === 1) { const v = cnt[0] === 1 ? -bareEval(0) : bareEval(1); return stm ? -v : v; }
    const h = (k1 >>> 0) & 65535; let v;
    if (ec1[h] === k1 && ec2[h] === k2) v = ecv[h];
    else { v = Math.round(evalWhite()); ec1[h] = k1; ec2[h] = k2; ecv[h] = v; }
    if (rem < 200) v *= 0.35 + 0.65 * Math.max(0, rem - ply) / 128;
    return Math.round(stm ? -v : v);
  }

  // ---------- ค้นหา ----------
  const TB = 20, TS_ = 1 << TB, TMK = TS_ - 1;
  let tk = null, tk2, td, tm_;
  function initTT() { if (!tk) { tk = new Int32Array(TS_); tk2 = new Int32Array(TS_); td = new Int32Array(TS_); tm_ = new Int32Array(TS_); } }
  function clearTT() { if (tk) { tk.fill(0); tk2.fill(0); td.fill(0); tm_.fill(0); } hist.fill(0); cm.fill(0); }
  const hist = new Int32Array(16 * 64), kill = new Int32Array(MAXPLY * 2 + 8), cm = new Int32Array(16 * 64);
  const mv = [], sc = [], qt = [], evs = new Int32Array(MAXPLY + 8);
  for (let i = 0; i < MAXPLY + 8; i++) { mv.push(new Int32Array(200)); sc.push(new Int32Array(200)); qt.push(new Int32Array(200)); }
  const LMR = new Uint8Array(64 * 64);
  for (let d = 1; d < 64; d++) for (let m = 1; m < 64; m++) LMR[d * 64 + m] = Math.max(0, Math.floor(0.6 + Math.log(d) * Math.log(m) / 2.1));
  let ply = 0, nodes = 0, stopAt = 0, maxNodes = 0, stop = false, rem = 9999, remBare = false;
  const now = () => performance.now();

  function isDraw() {
    if (irr >= 4) {
      const lo = hp - irr;
      for (let i = hp - 4; i >= lo && i >= 0; i -= 2) if (H1[i] === k1 && H2[i] === k2) return true;
    }
    return cnt[0] + cnt[1] <= 3 && insufficient();
  }
  const countOut = () => ply > rem && (remBare || (cnt[0] > 1 && cnt[1] > 1));
  function poll() { if ((nodes & 2047) === 0 && (now() > stopAt || nodes > maxNodes)) stop = true; }

  function pick(L, V, i, n) {
    let b = i; for (let j = i + 1; j < n; j++) if (V[j] > V[b]) b = j;
    const m = L[b], v = V[b]; L[b] = L[i]; V[b] = V[i]; L[i] = m; V[i] = v; return m;
  }
  function qs(al, be) {
    nodes++; poll(); if (stop) return 0;
    if (isDraw()) return 0;
    if (ply >= MAXPLY) return evaluate();
    const chk = inCheck(); let best = -INF;
    if (!chk) { best = evaluate(); if (best >= be) return best; if (best > al) al = best; }
    const L = mv[ply], V = sc[ply], n = gen(L, 0, !chk), st = best;
    for (let i = 0; i < n; i++) { const m = L[i]; V[i] = VAL[(m >> 12) & 7] * 16 - VAL[bd[m & 63] & 7] + (m >> 16 ? 900 : 0); }
    let any = false;
    for (let i = 0; i < n; i++) {
      const m = pick(L, V, i, n);
      if (!chk) {
        if (st + VAL[(m >> 12) & 7] + (m >> 16 ? 80 : 0) + 120 < al) continue;
        if (VAL[(m >> 12) & 7] < VAL[bd[m & 63] & 7] && see(m) < 0) continue;
      }
      make(m); if (attacked(ks[stm ^ 1], stm)) { unmake(); continue; }
      any = true; ply++; const v = -qs(-be, -al); ply--; unmake();
      if (stop) return 0;
      if (v > best) { best = v; if (v > al) { al = v; if (v >= be) break; } }
    }
    if (chk && !any) return -MATE + ply;
    return best;
  }
  function search(d, al, be, cut, nul) {
    if (d <= 0) return qs(al, be);
    nodes++; poll(); if (stop) return 0;
    const pv = be - al > 1, chk = inCheck();
    if (isDraw()) return 0;
    if (countOut()) return chk && !legal().length ? -MATE + ply : 0;
    if (ply >= MAXPLY) return evaluate();
    al = Math.max(al, -MATE + ply); be = Math.min(be, MATE - ply - 1); if (al >= be) return al;
    const h = k1 & TMK; let tmv = 0;
    if (tk[h] === k1 && tk2[h] === k2) {
      tmv = tm_[h];
      const e = td[h], dd = (e >> 2) & 127, fl = e & 3; let v = e >> 16;
      if (v > MATEB) v -= ply; else if (v < -MATEB) v += ply;
      if (!pv && dd >= d && !(Math.abs(v) > MATEB && MATE - Math.abs(v) > rem))
        if (fl === 3 || (fl === 2 && v >= be) || (fl === 1 && v <= al)) return v;
    }
    const c = stm, ev = evs[ply] = chk ? -INF : evaluate(), imp = !chk && ply > 1 && ev > evs[ply - 2];
    if (!pv && !chk && Math.abs(be) < MATEB) {
      if (d <= 6 && ev - (imp ? 60 : 85) * d >= be) return ev;
      if (d <= 2 && ev + 180 * d < al) { const q = qs(al, be); if (q <= al) return q; }
      if (nul && d >= 3 && ev >= be && cnt[c] > 3 && ph > 4) {
        H1[hp] = k1; H2[hp] = k2; HI[hp] = irr; HM[hp++] = 0; const oi = irr; irr = 0;
        stm ^= 1; k1 ^= ZS1; k2 ^= ZS2; ply++;
        const v = -search(d - 3 - (d >> 2) - Math.min(2, (ev - be) / 150 | 0), -be, -be + 1, !cut, false);
        ply--; stm ^= 1; k1 ^= ZS1; k2 ^= ZS2; hp--; irr = oi;
        if (stop) return 0;
        if (v >= be) return v > MATEB ? be : v;
      }
    }
    if (d >= 5 && !tmv && (pv || cut)) d--;
    const L = mv[ply], V = sc[ply], Q = qt[ply], n = gen(L, 0, false), kp = ply * 2;
    const pm = hp ? HM[hp - 1] : 0, cmi = pm ? bd[(pm >> 6) & 63] * 64 + ((pm >> 6) & 63) : 0;
    for (let i = 0; i < n; i++) {
      const m = L[i];
      if (m === tmv) V[i] = 1e9;
      else if (m >> 12) {
        const cv = VAL[(m >> 12) & 7], av = VAL[bd[m & 63] & 7];
        V[i] = (cv >= av || see(m) >= 0 ? 1e8 : -1e8) + cv * 16 - av + (m >> 16 ? 2000 : 0);
      } else if (m === kill[kp]) V[i] = 9e7; else if (m === kill[kp + 1]) V[i] = 8e7; else if (m === cm[cmi]) V[i] = 7e7;
      else V[i] = hist[bd[m & 63] * 64 + (m >> 6 & 63)];
    }
    let best = -INF, bm = 0, cn = 0, nq = 0; const a0 = al;
    for (let i = 0; i < n; i++) {
      const m = pick(L, V, i, n), quiet = !(m >> 12), sv = V[i];
      if (cn && best > -MATEB && !pv && !chk) {
        if (quiet) {
          if (d <= 6 && nq > (imp ? 4 + d * d : 3 + (d * d >> 1))) continue;
          if (d <= 5 && ev + 90 + 90 * d <= al) continue;
        } else if (d <= 4 && sv < 0 && see(m) < -80 * d) continue;
      }
      const hi = bd[m & 63] * 64 + (m >> 6 & 63);
      make(m); if (attacked(ks[c], c ^ 1)) { unmake(); continue; }
      cn++; ply++;
      const gc = inCheck(), nd = d - 1 + (gc && (sv > -1e7) ? 1 : 0);
      let v;
      if (cn === 1) v = -search(nd, -be, -al, false, true);
      else {
        let r = 0;
        if (d >= 3 && cn > (pv ? 3 : 1) && (quiet || sv < 0)) {
          r = LMR[Math.min(63, d) * 64 + Math.min(63, cn)];
          if (cut) r++; if (pv) r--; if (chk || gc) r--; if (!imp) r++;
          if (quiet) r -= sv > 6e7 ? 1 : Math.max(-2, Math.min(2, hist[hi] / 6000 | 0));
          r = Math.max(0, Math.min(nd - 1, r));
        }
        v = -search(nd - r, -al - 1, -al, true, true);
        if (r && v > al) v = -search(nd, -al - 1, -al, !cut, true);
        if (pv && v > al && v < be) v = -search(nd, -be, -al, false, true);
      }
      ply--; unmake(); if (stop) return 0;
      if (quiet) Q[nq++] = m;
      if (v > best) {
        best = v;
        if (v > al) {
          bm = m; al = v;
          if (v >= be) {
            if (quiet) {
              if (kill[kp] !== m) { kill[kp + 1] = kill[kp]; kill[kp] = m; }
              cm[cmi] = m;
              const b = Math.min(1600, d * d * 12);
              for (let j = 0; j < nq; j++) {
                const q = Q[j], z = bd[q & 63] * 64 + (q >> 6 & 63), g = q === m ? b : -b;
                hist[z] += g - (hist[z] * b / 16384 | 0);
              }
            }
            break;
          }
        }
      }
    }
    if (!cn) return chk ? -MATE + ply : 0;             // รุกจน / อับ
    if (d >= ((td[h] >> 2) & 127) - 4 || tk[h] !== k1 || best >= be) {
      let v = best; if (v > MATEB) v += ply; else if (v < -MATEB) v -= ply;
      tk[h] = k1; tk2[h] = k2; tm_[h] = bm || tmv; td[h] = v << 16 | Math.min(127, d) << 2 | (best >= be ? 2 : al > a0 ? 3 : 1);
    }
    return best;
  }
  // opt: {ms, nodes, depth, rem, bare, noise}
  function think(opt, info) {
    initTT(); const t0 = now(), list = opt.skip ? legal().filter(m => !opt.skip.includes(m)) : legal(); if (!list.length) return null;
    nodes = 0; ply = 0; stop = false;
    const soft = opt.ms || 1e9; stopAt = t0 + (opt.ms ? opt.ms * 1.0 : 1e9); maxNodes = opt.nodes || 1e15;
    if (opt.rem < 200) clearTT();
    rem = opt.rem == null ? 9999 : opt.rem; remBare = !!opt.bare;
    kill.fill(0); for (let i = 0; i < 1024; i++) hist[i] >>= 2;
    let rs = list.map(m => ({ m, v: -INF })), best = rs[0], prev = 0, depth = 0, stable = 0;
    const maxD = opt.depth || 60;
    for (let d = 1; d <= maxD; d++) {
      let w = 28, al = d >= 5 && !opt.all ? prev - w : -INF, be = d >= 5 && !opt.all ? prev + w : INF, done = false;
      while (!done) {
        let a = al, bv = -INF, bi = 0; ply = 0;
        for (let i = 0; i < rs.length; i++) {
          make(rs[i].m); ply = 1; let v; const gc = inCheck(), nd = d - 1 + (gc ? 1 : 0);
          if (i === 0 || opt.all) v = -search(nd, opt.all ? -INF : -be, opt.all ? INF : -a, false, true);
          else {
            const r = d >= 4 && i > 4 && !(rs[i].m >> 12) && !gc ? 1 : 0;
            v = -search(nd - r, -a - 1, -a, true, true);
            if (r && v > a && !stop) v = -search(nd, -a - 1, -a, true, true);
            if (v > a && v < be && !stop) v = -search(nd, -be, -a, false, true);
          }
          ply = 0; unmake(); if (stop) break;
          rs[i].v = v;
          if (v > bv) { bv = v; bi = i; if (v > a) { a = v; if (v > al) { if (rs[i] !== best) stable = 0; best = rs[i]; } } }
          if (v >= be) break;
        }
        if (stop) break;
        if (!opt.all) { const x = rs.splice(bi, 1)[0]; rs.unshift(x); }
        if (bv <= al && al > -INF) { al = Math.max(-INF, al - (w *= 3)); if (w > 900) al = -INF; }
        else if (bv >= be && be < INF) { be = Math.min(INF, be + (w *= 3)); if (w > 900) be = INF; }
        else { done = true; prev = bv; depth = d; }
      }
      if (stop) break;
      if (opt.all) { rs.sort((a, b) => b.v - a.v); best = rs[0]; }
      stable++;
      if (info) info({ depth: d, score: prev, nodes, ms: now() - t0, move: best.m });
      if (Math.abs(prev) > MATEB && d > (MATE - Math.abs(prev)) + 2) break;
      if (opt.ms) {
        if (rs.length === 1 && d >= 6) break;
        if (now() - t0 > soft * (stable > 5 ? 0.45 : 0.62)) break;
      }
    }
    let m = best.m;
    if (opt.noise) {                                   // ระดับง่าย: เลือกตาที่ใกล้เคียงแบบสุ่ม
      const c = rs.map(r => ({ m: r.m, v: r.v + (Math.random() + Math.random() - 1) * opt.noise })).sort((a, b) => b.v - a.v);
      if (prev < MATE - 2 || opt.noise > 150) m = c[0].m;
    }
    return { move: m, score: prev, depth, nodes, ms: now() - t0 };
  }

  // ---------- นับศักดิ์ ----------
  // ศักดิ์กระดาน 64: ไม่มีเบี้ยคว่ำเหลือ / ศักดิ์หมาก: ฝ่ายหนึ่งเหลือขุนตัวเดียว
  function material(c) { let v = 0; for (let j = c * 16; j < c * 16 + cnt[c]; j++) { const t = bd[pl[j]] & 7; if (t !== K) v += VAL[t]; } return v; }
  function pieceLimit(w) {
    const n = [0, 0, 0, 0, 0, 0, 0]; for (let j = w * 16; j < w * 16 + cnt[w]; j++) n[bd[pl[j]] & 7]++;
    return n[R] >= 2 ? 8 : n[R] ? 16 : n[S] >= 2 ? 22 : n[S] ? 44 : n[N] >= 2 ? 32 : 64;
  }
  // เรียกหลังเดินทุกครั้ง: mover คือฝ่ายที่เพิ่งเดิน
  function updateCount(cs, mover) {
    if (npawn) return null;
    const bare = cnt[0] === 1 ? 0 : cnt[1] === 1 ? 1 : -1;
    if (bare >= 0) {
      if (!cs || cs.type !== 'piece') return { type: 'piece', side: bare, n: cnt[0] + cnt[1], limit: pieceLimit(bare ^ 1) };
      return mover === cs.side ? { ...cs, n: cs.n + 1 } : cs;
    }
    const a = material(0), b = material(1), weak = a < b ? 0 : b < a ? 1 : -1;
    if (!cs) return { type: 'board', side: weak >= 0 ? weak : stm, n: 0, limit: 64 };
    if (weak >= 0 && weak !== cs.side) return { type: 'board', side: weak, n: 0, limit: 64 };
    return mover === cs.side ? { ...cs, n: cs.n + 1 } : cs;
  }
  const countRem = cs => cs ? { rem: (cs.limit - cs.n) * 2 + (stm === cs.side ? 0 : 1), bare: cs.type === 'piece' } : { rem: 9999 };
  function repeats() { let n = 1; for (let i = hp - 2; i >= hp - irr && i >= 0; i -= 2) if (H1[i] === k1 && H2[i] === k2) n++; return n; }

  load(START);
  return { START, load, fen, make, unmake, legal, perft, inCheck, think, clearTT, evaluate, evalWhite, see, gen, setWeights, defaultWeights,
    updateCount, countRem, repeats, insufficient, NF, X, PHMAX, inCheckSide: c => attacked(ks[c], c ^ 1),
    get board() { return bd; }, get turn() { return stm; }, get kings() { return ks; }, get phase() { return ph; }, get counts() { return cnt; }, MATE, MATEB };
}
if (typeof module !== 'undefined') module.exports = MakrukEngine;
