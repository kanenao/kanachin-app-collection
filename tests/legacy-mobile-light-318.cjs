'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync('rankings/index.html','utf8'),worker=fs.readFileSync('worker.js','utf8');
const shell=JSON.parse(worker.match(/const sharedDashboardShell127=("(?:[^"\\]|\\.)*");/)[1]),script=shell.match(/<script>([^]*?)<\/script>/)[1];
const bundle=JSON.parse(fs.readFileSync('live-ranking-updates/v0.5.183.json','utf8')),stable=JSON.parse(fs.readFileSync('live-ranking-updates/manifest.json','utf8'));
assert.equal(stable.version,'0.5.182');assert.equal(bundle.version,'0.5.183');
for(const f of ['server.cjs','details.cjs'])new Function(bundle.files[f]);
for(const [name,source] of Object.entries(bundle.files))assert.ok(Buffer.byteLength(source)<=512*1024,name+' exceeds original updater limit');assert.ok(bundle.files['details.cjs'].includes('legacy-mobile-light318'));assert.ok(html.includes('content-visibility:auto'));
const helper=html.slice(html.indexOf('function rankMobileLight318('),html.indexOf('function rankRacePlay165('));
const race=(mobile,hidden,reduced)=>new Function('window','document',helper+';return {rankRaceAllowed165,rankRaceCapture165}')({matchMedia:q=>({matches:q.includes('max-width')?mobile:reduced})},{hidden});
assert.equal(race(true,false,false).rankRaceAllowed165(),false);
assert.equal(race(true,false,false).rankRaceCapture165({getClientRects(){throw Error('mobile layout read');}}),null);
assert.equal(race(false,false,false).rankRaceAllowed165(),true);
assert.equal(race(false,true,false).rankRaceAllowed165(),false);
assert.equal(race(false,false,true).rankRaceAllowed165(),false);
function fake(mobile){
 let time=100000,health={status:'offline'},tick,peak=0;const frames=[],events={};
 const screen={append(f){frames.push(f);peak=Math.max(peak,frames.length);}},status={},message={};
 const document={hidden:false,getElementById:id=>({screen,status,message})[id],createElement(){return {style:{},contentWindow:{postMessage(){}},setAttribute(){},remove(){frames.splice(frames.indexOf(this),1);}}},addEventListener(){}};
 const window={matchMedia:()=>({matches:mobile}),location:{origin:'https://example.test'},addEventListener:(k,fn)=>events[k]=fn};
 new Function('window','document','localStorage','Date','setInterval','fetch','AbortSignal',script)(window,document,{getItem:()=>null,setItem(){}},{now:()=>time},fn=>{tick=fn},async()=>({ok:true,json:async()=>health}),{timeout:()=>null});
 return {frames,status,get peak(){return peak},advance:async ms=>{time+=ms;await tick();},setHealth:v=>{health=v},ready(){const frame=frames.find(x=>x.src.startsWith('https://'));events.message({source:frame.contentWindow,origin:'https://kane-nao.tail7d733c.ts.net',data:{type:'kanachin-ranking-ready',kickExtras:true}});}};
}
(async()=>{const m=fake(true);assert.equal(m.frames.length,1);assert.ok(m.frames[0].src.includes('/dashboard'));await m.advance(18000);assert.equal(m.frames.length,1);assert.ok(m.frames[0].src.includes('view=standby'));m.setHealth({status:'online',rankingReady:false});await m.advance(60000);assert.ok(m.frames[0].src.includes('view=standby'));m.setHealth({status:'online',rankingReady:true});await m.advance(30000);assert.equal(m.frames.length,1);assert.ok(m.frames[0].src.includes('/dashboard'));m.ready();assert.equal(m.status.hidden,true);assert.equal(m.peak,1);
 const d=fake(false);assert.equal(d.frames.length,2);d.ready();assert.equal(d.frames.length,1);assert.equal(d.status.hidden,true);
 console.log('Legacy mobile: no concurrent iframes, healthy recovery, no mobile layout reads, desktop behavior and manifest preservation passed');
})().catch(e=>{console.error(e);process.exitCode=1});
