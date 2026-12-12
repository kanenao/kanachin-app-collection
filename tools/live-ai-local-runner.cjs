'use strict';
// Separate local process: never modifies the ranking server or publishes AI drafts.
const {createAnalysisQueue}=require('./live-ai-queue.cjs');
const {createHomeEvidenceAdapter,attachCommentEvidence}=require('./live-ai-home-evidence.cjs');
const fs=require('node:fs'),path=require('node:path');
const MAX_BYTES=4*1024*1024;
async function readLocalSnapshot(port,fetcher=globalThis.fetch){
 if(!Number.isSafeInteger(port)||port<1||port>65535)throw Error('invalid port');
 const r=await fetcher('http://127.0.0.1:'+port+'/api/rankings',{redirect:'error',headers:{accept:'application/json'},signal:AbortSignal.timeout(8000)});
 if(!r.ok||!r.body||!/^application\/json\b/i.test(r.headers.get('content-type')||''))throw Error('snapshot unavailable');
 const reader=r.body.getReader(),decoder=new TextDecoder();let bytes=0,raw='';
 try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>MAX_BYTES)throw Error('snapshot limit');raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();}
 finally{await reader.cancel().catch(()=>{});}
 return JSON.parse(raw);
}
function readPrivateMedia(dir){try{const file=path.join(path.resolve(dir),'live-ai-media-evidence.json'),st=fs.statSync(file);if(!st.isFile()||st.size>MAX_BYTES)return [];const d=JSON.parse(fs.readFileSync(file,'utf8'));return d?.schema===1&&Array.isArray(d.rows)&&d.rows.length<=150?d.rows:[];}catch{return [];}}
function attachJournalism(inputs,rows,now){const by=new Map();for(const r of rows){if(typeof r?.key!=='string'||r.optIn!==true)continue;if(by.has(r.key))by.set(r.key,null);else by.set(r.key,r);}return inputs.map(i=>{const r=by.get(i.platform+'|'+i.id+'|'+i.startedAt);return {...i,journalismEnabled:true,...(r?{mediaOptIn:true,mediaEvidence:r.mediaEvidence}:{})};});}
async function readCommentSummaries(dir){
 const file=path.join(path.resolve(dir),'live-ai-comment-summaries.json'),h=await fs.promises.open(file,'r');
 try{
  const stat=await h.stat();if(!stat.isFile()||stat.size>512*1024)throw Error('comment summary size');
  const buffer=Buffer.alloc(stat.size+1);let n=0;
  while(n<buffer.length){const {bytesRead}=await h.read(buffer,n,buffer.length-n,null);if(!bytesRead)break;n+=bytesRead;}
  if(n!==stat.size)throw Error('comment summary changed');
  return JSON.parse(buffer.subarray(0,n).toString('utf8'));
 }finally{await h.close();}
}
function createLocalRunner({enabled=false,model,port,queue,adapter,read=readLocalSnapshot,readComments,clock=Date.now,journalismEnabled=false,readMedia=()=>[]}={}){
 const q=queue||createAnalysisQueue({enabled,model,clock}),a=adapter||createHomeEvidenceAdapter();
 let busy=false,lastGood=null,lastError=null,commentSourceStatus=readComments?'unavailable':'disabled';
 async function cycle(){
  if(!enabled)return {status:'disabled'};
  if(busy)return {status:'busy'};busy=true;
  try{
   const snapshot=await read(port),now=clock(),v=a.convert(snapshot,now);
   if(!v)throw Error('invalid or stale snapshot');
   let inputs=v.inputs;
   if(readComments){
    commentSourceStatus='unavailable';
    try{inputs=attachCommentEvidence(inputs,await readComments(),clock());if(inputs.some(i=>i.excerptKind==='public-comment-summary'))commentSourceStatus='matched';}catch{}
   }
   if(journalismEnabled)inputs=attachJournalism(inputs,await readMedia(),clock());
   if(!q.replace(inputs,v.observedAt,clock()))throw Error('invalid or stale snapshot');
   lastGood=now;lastError=null;return await q.tick();
  }catch{lastError='snapshot-or-analysis-unavailable';return {status:'unavailable'};}
  finally{busy=false;}
 }
 function view(){const now=clock();return {schema:1,publication:'review-required',checkedAt:now,lastGood,lastError,commentSourceStatus,sourceStatus:lastGood!==null&&now-lastGood<=90000&&!lastError?'ok':'unavailable',...q.view(now)};}
 return {cycle,view};
}
function savePrivateView(dir,view){
 if(typeof dir!=='string'||!dir.trim())throw Error('private output directory required');
 const root=path.resolve(dir);fs.mkdirSync(root,{recursive:true,mode:0o700});
 const file=path.join(root,'live-ai-drafts.json'),tmp=path.join(root,'.live-ai-drafts-'+process.pid+'.tmp');
 try{fs.writeFileSync(tmp,JSON.stringify(view,null,2)+'\n',{flag:'wx',mode:0o600});fs.renameSync(tmp,file);}finally{try{fs.unlinkSync(tmp);}catch{}}
}
async function main(env=process.env){
 if(env.LIVE_AI_ENABLED!=='1'){console.log('LIVE AI disabled.');return;}
 const port=Number(env.LIVE_AI_HOME_PORT),model=env.LIVE_AI_MODEL,dir=env.LIVE_AI_PRIVATE_DIR;
 if(!Number.isSafeInteger(port)||port<1||port>65535||!/^[a-zA-Z0-9_.:/-]{1,80}$/.test(model||'')||!dir)throw Error('Set LIVE_AI_HOME_PORT, LIVE_AI_MODEL and LIVE_AI_PRIVATE_DIR');
 const runner=createLocalRunner({enabled:true,model,port,readComments:env.LIVE_AI_COMMENT_SUMMARIES_ENABLED==='1'?()=>readCommentSummaries(dir):undefined,journalismEnabled:env.LIVE_AI_JOURNALISM_ENABLED==='1',readMedia:()=>readPrivateMedia(dir)});let stopping=false;
 for(const sig of ['SIGINT','SIGTERM'])process.once(sig,()=>{stopping=true;});
 while(!stopping){const start=Date.now();await runner.cycle();savePrivateView(dir,runner.view());if(!stopping)await new Promise(r=>setTimeout(r,Math.max(1000,15000-(Date.now()-start))));}
}
if(require.main===module)main().catch(e=>{console.error('LIVE AI local runner:',e.message);process.exitCode=1;});
module.exports={readLocalSnapshot,readCommentSummaries,createLocalRunner,savePrivateView,readPrivateMedia,attachJournalism,attachCommentEvidence};
