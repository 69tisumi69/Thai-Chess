const fs=require('fs');let src=fs.readFileSync(__dirname+'/../src/engine.js','utf8');
let k=0;src=src.replace(/mgs \+= (.+?) \* WM\[(.+?)\]; egs \+= .+?;/g,(_,c,i)=>{k++;return `TR[${i}] += ${c};`});
src=src.replace("load(START);\n  return {","load(START);\n  return { TR, ").replace("const KA = ","const TR = new Float64Array(NF);const KA = ");console.log('sites',k);
const m={exports:{}};new Function('module',src)(m);const E=m.exports(),R=require('../src/engine.js')();
const NF=E.NF,lines=[1,2].flatMap(i=>fs.readFileSync(`data${i}.txt`,'utf8').trim().split('\n'));
const I=[],C=[],off=[0],PHs=[],Y=[];const w0=R.defaultWeights();let err=0;
for(const l of lines){const [f,s,r]=l.split('|');E.load(f);if(Math.min(...E.counts)===1)continue;E.TR.fill(0);E.evalWhite();
 const b=E.board;for(let q=0;q<64;q++)if(b[q]){const p=b[q],c=p>>3,t=p&7,z=c?q^56:q,ff=z&7;E.TR[(t-1)*32+(z>>3)*4+(ff<4?ff:7-ff)]+=c?-1:1}
 const h=Math.min(1,E.phase/E.PHMAX);let v=0;
 for(let i=0;i<NF;i++)if(E.TR[i]){I.push(i);C.push(E.TR[i]);v+=E.TR[i]*(h*w0[i]+(1-h)*w0[NF+i])}
 off.push(I.length);PHs.push(h);R.load(f);err=Math.max(err,Math.abs(v-R.evalWhite()));
 Y.push(0.75/(1+Math.exp(-s/250))+0.25*r)}
console.log('pos',Y.length,'trace err',err);
const w=Float64Array.from(w0),M=new Float64Array(2*NF),V=new Float64Array(2*NF),G=new Float64Array(2*NF),n=Y.length;
const val=j=>j%20===0;let step=0;const EP=+process.argv[2]||40;
for(let ep=0;ep<EP;ep++){let tl=0,vl=0,vn=0,tn=0;const lr=ep<EP*.6?1.0:ep<EP*.85?.3:.08;let bs=0;G.fill(0);
 for(let jj=0;jj<n;jj++){const j=(jj*7919+ep*31)%n;let v=0;const h=PHs[j];for(let a=off[j];a<off[j+1];a++)v+=C[a]*(h*w[I[a]]+(1-h)*w[NF+I[a]]);
  const p=1/(1+Math.exp(-v/250)),d=p-Y[j];if(val(j)){vl+=d*d;vn++;continue}tl+=d*d;tn++;const g=d*p*(1-p);
  for(let a=off[j];a<off[j+1];a++){G[I[a]]+=g*C[a]*h;G[NF+I[a]]+=g*C[a]*(1-h)}
  if(++bs===2048){step++;for(let e=0;e<2;e++)for(let t=0;t<6;t++){let mean=0,o=e*NF+t*32;for(let s=0;s<32;s++)mean+=w[o+s]/32;for(let s=0;s<32;s++)G[o+s]+=(w[o+s]-(t==5?0:mean))*2e-3}
   for(let i=0;i<2*NF;i++){const q=G[i]/bs;M[i]=.9*M[i]+.1*q;V[i]=.999*V[i]+.001*q*q;w[i]-=lr*M[i]/(1-.9**step)/(Math.sqrt(V[i]/(1-.999**step))+1e-9);G[i]=0}bs=0}}
 if(ep%5===0||ep===EP-1)console.log(ep,'train',(tl/tn).toFixed(6),'val',(vl/vn).toFixed(6))}
const o=Array.from(w,x=>Math.round(x));fs.writeFileSync(__dirname+'/../src/weights.json',JSON.stringify(o));
for(let t=0;t<6;t++)for(let e=0;e<2;e++)console.log('PMSNRK'[t],e?'eg':'mg',(o.slice(e*NF+t*32,e*NF+t*32+32).reduce((a,b)=>a+b)/32).toFixed(0));
console.log('mg',o.slice(192,224).join(' '));console.log('eg',o.slice(NF+192).join(' '));
