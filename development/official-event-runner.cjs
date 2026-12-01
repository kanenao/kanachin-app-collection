'use strict';
// Standalone trial runner: does not modify the production ranking server.
const fs=require('node:fs/promises');
const path=require('node:path');
const {parseOfficialEventList,mergeOfficialEventList}=require('./official-event-discovery.cjs');
const {collectRanking,compareRankings}=require('./official-event-rankings.cjs');
const {createEventUpdater}=require('./official-event-updater.cjs');
const file=path.resolve(process.env.NICO_EVENT_STATE||path.join(__dirname,'data','official-events.json'));
async function read(url,asJson){
 const u=new URL(url);
 if(u.protocol!=='https:'||u.username||u.password||u.port||!((u.hostname==='site.live.nicovideo.jp'&&u.pathname==='/event.html')||(u.hostname==='audition.nicovideo.jp'&&/^\/capi\/v1\/auditions\/[a-z0-9_-]+\/rankings$/.test(u.pathname))))throw Error('unexpected endpoint');
 const response=await fetch(u,{redirect:'error',signal:AbortSignal.timeout(15000),headers:{accept:asJson?'application/json':'text/html'}});
 if(!response.ok)throw Object.assign(Error('HTTP '+response.status),{status:response.status});
 const reader=response.body.getReader(),chunks=[];let bytes=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>4000000)throw Error('response too large');chunks.push(Buffer.from(value));}}finally{await reader.cancel().catch(()=>{});}
 const raw=Buffer.concat(chunks).toString('utf8');return asJson?JSON.parse(raw):raw;
}
const updater=createEventUpdater({
 readText:u=>read(u,false),readJson:u=>read(u,true),parseList:parseOfficialEventList,mergeList:mergeOfficialEventList,collect:collectRanking,compare:compareRankings,
 load:async()=>{try{const st=await fs.stat(file);if(st.size>25000000)throw Error('state too large');return JSON.parse(await fs.readFile(file,'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}},
 save:async state=>{const raw=JSON.stringify(state);if(Buffer.byteLength(raw)>25000000)throw Error('state too large');await fs.mkdir(path.dirname(file),{recursive:true});const tmp=file+'.'+process.pid+'.tmp';try{await fs.writeFile(tmp,raw,{mode:0o600});await fs.rename(tmp,file);}finally{await fs.rm(tmp,{force:true}).catch(()=>{});}}
});
let stopped=false;
process.on('SIGINT',()=>{stopped=true;});process.on('SIGTERM',()=>{stopped=true;});
(async()=>{do{
 try{const r=await updater.tick();console.log(JSON.stringify({at:new Date().toISOString(),status:r.status,eventCount:r.state.events.length,rankingCount:Object.keys(r.state.rankings).length,errors:r.errors||{}}));if(process.argv.includes('--once')&&/error|paused/.test(r.status))process.exitCode=1;}
 catch(e){console.error('Official event trial: '+String(e.message||e));if(process.argv.includes('--once'))process.exitCode=1;}
 if(process.argv.includes('--once')||stopped)break;
 await new Promise(r=>setTimeout(r,10000));
}while(!stopped);})().catch(e=>{console.error(e.message);process.exitCode=1;});
