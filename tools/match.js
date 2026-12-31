// node match.js <id> <secs> <ourSpec> <oppSpec> ; spec: ms | fs:nodes 1000 | w:default
const FS=require('./fs.js'),Eng=require('../src/engine.js'),fs=require('fs');const [,,id,secs,ours,opp]=process.argv;
const W=JSON.parse(fs.readFileSync(__dirname+'/../src/weights.json'));const T=Date.now()+secs*1000;
const mk=s=>{if(s.startsWith('fs:'))return{f:FS(),lim:s.slice(3)};const [lim,file]=s.split('@');const e=(file?require(file==='default'?'../src/engine.js':file):Eng)(s.includes('default')?null:W);return{e,opt:lim[0]=='n'?{nodes:+lim.slice(1)}:{ms:+lim}}};
const A=mk(ours),B=mk(opp),G=Eng(W);let w=0,d=0,l=0,dep=0,dn=0;let seed=+id*7919+1;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff};
(async()=>{let open=[];for(let g=0;Date.now()<T;g++){
 if(g%2===0){open=[];G.load(G.START);for(let i=0;i<6;i++){const L=G.legal();const m=L[rnd()*L.length|0];open.push(m);G.make(m)}if(Math.abs(G.evalWhite())>150){g--;continue}}
 G.load(G.START);for(const x of [A,B])if(x.e){x.e.load(G.START);x.e.clearTT()}else x.f.newgame();const mv=[];const play=m=>{mv.push(FS.uci(m));G.make(m);A.e&&A.e.make(m);B.e&&B.e.make(m)};open.forEach(play);
 let cs=null,res=.5;for(let k=0;k<400;k++){const L=G.legal();if(!L.length){res=G.inCheck()?(G.turn?1:0):.5;break}if(G.repeats()>=3||G.insufficient()||(cs&&cs.n>cs.limit))break;
  const x=(G.turn^(g&1))?B:A;let m;if(x.e){const c=G.countRem(cs);const r=x.e.think({...x.opt,...c});m=r.move;if(x===A){dep+=r.depth;dn++}}else{const r=await x.f.go('position startpos moves '+mv.join(' '),x.lim);m=L.find(q=>FS.uci(q)===r.move)}
  const s=G.turn;play(m);cs=G.updateCount(cs,s)}
 if(g&1)res=1-res;if(res===1)w++;else if(res===0)l++;else d++;}
console.log(id,`W${w} D${d} L${l} avgdepth ${(dep/dn).toFixed(1)}`);process.exit()})();
