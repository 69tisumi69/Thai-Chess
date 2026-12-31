const {spawn}=require('child_process');
module.exports=function(opts={}){const p=spawn(process.env.FAIRY||'fairy-stockfish');let buf='',cb=null,score=0;
p.stdout.on('data',d=>{buf+=d;let i;while((i=buf.indexOf('\n'))>=0){const l=buf.slice(0,i);buf=buf.slice(i+1);let m;
 if((m=l.match(/score (cp|mate) (-?\d+)/)))score=m[1]=='cp'?+m[2]:(+m[2]>0?20000:-20000);
 if(l.startsWith('bestmove')&&cb){const c=cb;cb=null;c({move:l.split(' ')[1],score})}}});
const w=s=>p.stdin.write(s+'\n');w('uci');w('setoption name UCI_Variant value makruk');w('setoption name Hash value 64');for(const k in opts)w(`setoption name ${k} value ${opts[k]}`);
return{go:(pos,lim)=>new Promise(r=>{cb=r;w(pos);w('go '+lim)}),newgame:()=>w('ucinewgame'),quit:()=>p.kill()}};
module.exports.uci=m=>{const s=q=>'abcdefgh'[q&7]+((q>>3)+1);return s(m&63)+s(m>>6&63)+(m>>16?'m':'')};
