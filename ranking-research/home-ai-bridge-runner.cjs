'use strict';
// Local sidecar. Reads trusted operator-owned permission and clip metadata.
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const {createHomeBridge}=require('./home-ai-bridge.cjs');
const MAX=4*1024*1024;
async function readJson(file){
 const fd=await fs.open(file,'r');
 try{const st=await fd.stat();if(!st.isFile()||st.size>MAX)throw Error('size');const b=await fd.readFile();if(b.length>MAX)throw Error('size');return JSON.parse(b.toString('utf8'));}
 finally{await fd.close();}
}
async function fetchSnapshot(port,fetcher=globalThis.fetch){
 if(!Number.isSafeInteger(port)||port<1||port>65535)throw Error('invalid port');
 const res=await fetcher('http://127.0.0.1:'+port+'/api/rankings',{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8000)});
 if(!res.ok||!res.body?.getReader)throw Error('unavailable');
 const reader=res.body.getReader(),chunks=[];let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX)throw Error('size');chunks.push(value);}}
 finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
 return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
async function writeAtomic(file,data){
 const tmp=path.join(path.dirname(file),'.ai-input-'+crypto.randomUUID()+'.tmp');
 let fd;
 try{fd=await fs.open(tmp,'wx',0o600);await fd.writeFile(JSON.stringify(data),'utf8');await fd.sync();await fd.close();fd=null;await fs.rename(tmp,file);}
 finally{if(fd)await fd.close().catch(()=>{});await fs.unlink(tmp).catch(()=>{});}
}
function createBridgeRunner({loadSnapshot,loadPolicy,write,clock=Date.now}={}){
 if([loadSnapshot,loadPolicy,write].some(f=>typeof f!=='function'))throw Error('invalid runner options');
 const bridge=createHomeBridge({clock});let busy=false;
 async function tick(){
  if(busy)return {status:'busy'};busy=true;
  try{
   let data;
   try{
    const [snapshot,policy]=await Promise.all([loadSnapshot(),loadPolicy()]);
    const now=clock();
    if(snapshot?.status!=='ok'||policy?.schema!==1||!Number.isSafeInteger(policy.generatedAt)||policy.generatedAt>now||now-policy.generatedAt>60000||!Array.isArray(policy.permissions)||!Array.isArray(policy.clips))throw Error('stale or invalid input');
    data={...bridge.build(snapshot,policy.permissions,policy.clips),validUntil:policy.generatedAt+60000};
   }catch{data=bridge.build(null,[],[]);}
   await write(data);return {status:'written',observations:data.observations.length,clips:data.clips.length};
  }catch{return {status:'write-failed'};}
  finally{busy=false;}
 }
 return {tick};
}
async function main(){
 const [portArg,policyFile,outputFile]=process.argv.slice(2),port=Number(portArg);
 if(!Number.isSafeInteger(port)||port<1||port>65535||!policyFile||!outputFile||path.resolve(policyFile)===path.resolve(outputFile))throw Error('usage: home-ai-bridge-runner.cjs port policy.json ai-input.json');
 const runner=createBridgeRunner({loadSnapshot:()=>fetchSnapshot(port),loadPolicy:()=>readJson(policyFile),write:data=>writeAtomic(outputFile,data)});
 let stopped=false,timer=null;async function loop(){if(stopped)return;const r=await runner.tick();if(r.status==='write-failed')console.error('AI bridge: input write failed');if(!stopped)timer=setTimeout(loop,5000);}
 for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{stopped=true;if(timer)clearTimeout(timer);});
 await loop();
}
if(require.main===module)main().catch(()=>{console.error('AI bridge startup failed');process.exitCode=1;});
module.exports={createBridgeRunner,fetchSnapshot,writeAtomic,readJson};
