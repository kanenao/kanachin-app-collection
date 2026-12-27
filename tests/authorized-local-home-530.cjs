'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const bundle=JSON.parse(fs.readFileSync('live-ranking-updates/v0.5.238.json','utf8'));assert.equal(bundle.version,'0.5.238');assert.ok(bundle.files['server.cjs'].includes('retire237()'));
const source=bundle.files['live-stats.cjs'],a=source.indexOf('const homeArchiveModules308=')+'const homeArchiveModules308='.length,b=source.indexOf(';\n',a);assert.ok(b>a);const modules=JSON.parse(source.slice(a,b)),cache=new Map();
function load(name){if(!Object.hasOwn(modules,name))return require(name);if(cache.has(name))return cache.get(name).exports;const m={exports:{}};cache.set(name,m);new Function('require','module','exports',modules[name])(load,m,m.exports);return m.exports;}
const {createReporterHome320}=load('./reporter-home-320.cjs'),{reporterActions320,reporterDomain320}=load('reporter-home-320.mjs');
assert.ok(reporterActions320.has('authorized-local-import'));const dir=fs.mkdtempSync(path.join(os.tmpdir(),'reporter530-'));
(async()=>{try{
 const secret='x'.repeat(64),h=createReporterHome320(dir,secret),now=Date.now(),draft={schema:1,kind:'authorized-local-530',p:'nico',id:'lv123456',start:now-600000,from:now-25000,to:now-1000,materialKind:'video',claims:{video:'まな板の上に刻んだ野菜が並ぶ'},analysis:{model:'gemma3:4b',whisper:'none',frames:4,audioSeconds:0,speechSegments:0,doubleChecked:true}};
 const signed=async(action,payload={})=>{const body=JSON.stringify({action,payload}),at=String(now),nonce=crypto.randomUUID(),sig=crypto.createHmac('sha256',reporterDomain320+secret).update(at+'\n'+nonce+'\n'+body).digest('hex');return h.run(body,{'x-report-time':at,'x-report-nonce':nonce,'x-report-signature':sig},now)};
 assert.equal((await signed('authorized-local-import',{draft,confirmed:true})).data.error,'input');
 assert.equal((await signed('authorized-local-import',{draft,confirmed:true,rightsConfirmed:true})).data.published,true);
 const publicRows=(await signed('read')).data;assert.equal(publicRows.length,1);assert.equal(publicRows[0].rightsVerified,true);assert.match(publicRows[0].paper,/野菜/);
 const state=JSON.parse(fs.readFileSync(path.join(dir,'reporter-state-320.json'),'utf8'));assert.ok(state['reports-v1'].items[0].approved);
 assert.equal((await signed('authorized-local-import',{draft:{...draft,rawAudio:'raw'},confirmed:true,rightsConfirmed:true})).data.error,'input');
 assert.equal((await signed('article-list')).data.rows[0].public,true);
 console.log('Exact v0.5.238 embedded home module: authenticated import, gate, persistence and archive retirement preserved PASS');
 }finally{fs.rmSync(dir,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1});
