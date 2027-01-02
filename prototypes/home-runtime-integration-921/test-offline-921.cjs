'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net'),{spawn}=require('node:child_process');
const root=path.resolve(process.argv[2]),data=fs.mkdtempSync(path.join(os.tmpdir(),'rank-capability-offline-'));
async function run(){
 const portHolder=net.createServer();await new Promise(r=>portHolder.listen(0,'127.0.0.1',r));const port=portHolder.address().port;await new Promise(r=>portHolder.close(r));
 const env={...process.env,RANKING_OFFLINE_TEST:'1',RANKING_AUTO_UPDATE:'0',RANKING_DATA_DIR:data,RANKING_PORT:String(port),RANKING_BOARD_ENABLED:'1',RANKING_TV_CHAT_ENABLED:'1',RANKING_BOARD_ACTIVE_CATEGORIES_ENABLED:'1',RANKING_BOARD_AUTO_PUBLISH_NEW_THREADS:'1',BOARD_HOME_LINK_SECRET:'ab'.repeat(32),TV_CHAT_HOME_LINK_SECRET:'cd'.repeat(32)};
 delete env.RANKING_MONITOR_PORT;delete env.KICK_CLIENT_ID;delete env.KICK_CLIENT_SECRET;
 const child=spawn(process.execPath,[path.join(root,'.updates','v1.4.6','server.cjs')],{cwd:root,env,stdio:['ignore','pipe','pipe']});let logs='';child.stdout.on('data',d=>logs+=d);child.stderr.on('data',d=>logs+=d);
 try{
 const end=Date.now()+15000;let health;while(Date.now()<end){try{const r=await fetch('http://127.0.0.1:'+port+'/health?summary=1',{signal:AbortSignal.timeout(1000)});if(r.ok){health=await r.json();break}}catch{}await new Promise(r=>setTimeout(r,100));}
 assert.equal(health?.mode,'hybrid-v1.4.6');
 for(const endpoint of ['board-v1','tv-shared-chat-v1']){const r=await fetch('http://127.0.0.1:'+port+'/api/internal/'+endpoint,{method:'POST',headers:{'content-type':'application/json'},body:'{}'});assert.equal(r.status,503,endpoint);}
 assert.equal(fs.existsSync(path.join(data,'board-v1.sqlite')),false);assert.equal(fs.existsSync(path.join(data,'tv-shared-chat-v1.sqlite')),false);
 console.log('Actual isolated core HTTP: ranking health 200; offline/uncommitted board + chat closed 503, no DB created PASS');
 }catch(e){console.error(logs);throw e;}finally{if(child.exitCode===null&&child.signalCode===null){const done=new Promise(r=>child.once('exit',r));child.kill('SIGTERM');await done;}fs.rmSync(data,{recursive:true,force:true});}
}
run().catch(e=>{console.error(e);process.exitCode=1});
