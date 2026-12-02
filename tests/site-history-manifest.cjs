'use strict';
const fs=require('node:fs'),vm=require('node:vm'),a=require('node:assert/strict');
const html=fs.readFileSync('index.html','utf8'),script=html.match(/<script id="site-history-manifest">([^]*?)<\/script>/)?.[1];
a.ok(script);a.equal((html.match(/id="update-history"/g)||[]).length,1);a.ok(html.includes('href="/#update-history"'));
const manifest=v=>({schema:1,channel:'stable',version:v,bundle:'v'+v+'.json',sha256:'a'.repeat(64)});
async function run(response){
 const version={textContent:'v0.5.134'},status={textContent:''},rows=['0.5.135','0.5.136'].map(v=>({dataset:{homeVersion:v,historyState:'candidate'},label:{textContent:'開発候補（記録時）'},querySelector(){return this.label;}}));
 let calls=0,cleared=0;
 const document={getElementById:id=>id==='history-stable-version'?version:status,querySelectorAll:()=>rows};
 await vm.runInNewContext(script,{document,AbortController,setTimeout:()=>1,clearTimeout:()=>cleared++,fetch:async(url,options)=>{calls++;a.equal(url,'/live-ranking-updates/manifest.json');a.equal(options.cache,'no-store');if(response instanceof Error)throw response;return response;}});
 // The IIFE starts an asynchronous task; flush its promise chain.
 await new Promise(resolve=>setImmediate(resolve));
 a.equal(calls,1);a.equal(cleared,1);return {version,status,rows};
}
(async()=>{
 let s=await run({ok:true,json:async()=>manifest('0.5.136')});a.equal(s.version.textContent,'v0.5.136');a.equal(s.rows[1].dataset.historyState,'stable');a.equal(s.rows[0].dataset.historyState,'candidate');a.match(s.status.textContent,/端末適用は未確認/);
 s=await run({ok:true,json:async()=>manifest('0.5.140')});a.equal(s.version.textContent,'v0.5.140');a.ok(s.rows.every(r=>r.dataset.historyState==='candidate'));
 for(const response of [{ok:false,status:503},new Error('offline'),{ok:true,json:async()=>({...manifest('0.5.136'),channel:'beta'})},{ok:true,json:async()=>({...manifest('0.5.136'),bundle:'wrong.json'})},{ok:true,json:async()=>({...manifest('0.5.136'),sha256:'wrong'})}]){
 s=await run(response);a.equal(s.version.textContent,'v0.5.134');a.match(s.status.textContent,/取得不可/);a.ok(s.rows.every(r=>r.dataset.historyState==='candidate'));}
 console.log('History manifest refresh, exact version match, unknown releases and fallback passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
