'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const worker=fs.readFileSync('worker.js','utf8'),html=fs.readFileSync('rankings/index.html','utf8');
const shellStart=worker.indexOf('const sharedDashboardShell127='),shellEnd=worker.indexOf(';\n// Single source of truth',shellStart);
assert(shellStart>=0&&shellEnd>shellStart);
const shell=vm.runInNewContext(worker.slice(shellStart,shellEnd)+';sharedDashboardShell127');
assert(shell.includes('/api/ranking-page?view=standby&shell=1'));
const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
for(const script of scripts)new vm.Script(script);
const main=scripts.find(s=>s.includes('function requestStartupSnapshot312'));
assert(main);
const mode=main.match(/const shellStandby313=[^;]+;/)[0];
for(const [search,expected] of [['?view=standby&shell=1',true],['?view=standby',false],['?shell=1',false],['',false]]){
 assert.equal(vm.runInNewContext(mode+'shellStandby313',{URLSearchParams,location:{search}}),expected);
}
const enhanced=main.slice(main.indexOf('async function checkEnhanced(){'),main.indexOf('document.addEventListener("visibilitychange",()=>{if(document.hidden)clearTimeout(enhancedTimer)'));
const snapshot=main.slice(main.indexOf('function requestStartupSnapshot312(){'),main.indexOf('async function autoRankTick(){'));
(async()=>{
 let fetched=0,painted=0,duplicatePaints=0;
 const frame={status:'ok',fetchedAt:new Date().toISOString(),entries:[{id:'a'}]};
 const ctx={shellStandby313:true,document:{hidden:false},enhancedTimer:null,enhancedBusy:false,clearTimeout(){},fetch(){fetched++;throw Error('unexpected home request');}};
 await vm.runInNewContext(enhanced+';checkEnhanced()',ctx);
 assert.equal(fetched,0,'shell standby must not fetch home ranking data');
 const c={document:{hidden:false},rankingSnapshotTried:false,enhancedMode:false,rankPrevious:new Map(),rankPanels:[{dataset:{platform:'nico'}},{dataset:{platform:'kick'}}],Date,AbortSignal,fetch:async()=>({ok:true,json:async()=>({status:'ok',nico:frame,kick:frame})}),acceptRankFrame(panel,data){assert.equal(data.fromSnapshot,true);painted++;c.rankPrevious.set(panel.dataset.platform,data);},renderRanking(){duplicatePaints++;}};
 vm.runInNewContext(snapshot+';requestStartupSnapshot312()',c);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(painted,2);assert.equal(duplicatePaints,0);assert.equal(c.rankPrevious.size,2);
 assert(main.includes('renderRanking(panel,data,data.fromSnapshot===true)'));
 assert(main.includes('shellStandby313?3000:15000'));
 assert(main.includes('if(shellStandby313){setEnhancedMode(false,'));
 assert(html.includes('if(!box||shellStandby313)return;'));
 console.log('ranking startup: script syntax, standby ownership, one paint per snapshot, fallback timing passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
