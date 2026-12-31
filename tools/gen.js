const fs=require('fs'),FS=require('./fs.js'),E=require('../src/engine.js')();const id=process.argv[2],T=Date.now()+ +process.argv[3]*1000;
(async()=>{const f=FS(),out=fs.createWriteStream('data'+id+'.txt');let g=0;
while(Date.now()<T){E.load(E.START);f.newgame();const mv=[],rec=[];let bad=0;const n=4+Math.random()*10|0;
 for(let i=0;i<n;i++){const l=E.legal();if(!l.length)break;const m=l[Math.random()*l.length|0];mv.push(FS.uci(m));E.make(m)}
 let cs=null,res=0.5,big=0;
 for(let k=0;k<320;k++){const l=E.legal();if(!l.length){res=E.inCheck()?(E.turn?1:0):0.5;break}if(E.repeats()>=3||E.insufficient())break;if(cs&&cs.n>cs.limit)break;
  const start=k==0?1:0;const r=await f.go('position startpos moves '+mv.join(' '),'nodes 4000');const m=l.find(x=>FS.uci(x)===r.move);if(m===undefined){console.log('no move',r.move,E.fen());break}
  const wsc=E.turn?-r.score:r.score;if(start&&Math.abs(wsc)>500)break;
  if(!E.inCheck()&&!(m>>12)&&Math.abs(wsc)<3000)rec.push(E.fen()+'|'+wsc);
  if(Math.abs(wsc)>=15000){if(++big>4){res=wsc>0?1:0;break}}else big=0;
  const s=E.turn;mv.push(FS.uci(m));E.make(m);cs=E.updateCount(cs,s)}
 for(const x of rec)out.write(x+'|'+res+'\n');g++}
console.log(id,'games',g);out.end(()=>process.exit())})();
