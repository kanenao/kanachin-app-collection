'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const [input,output]=process.argv.slice(2);
const raw=fs.readFileSync(input);
assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),'132b1717144203d9aea8eaf26bfbe1aa4bb36244711c1828e9d1f26a999dafe0','exact installed engine 1.1.0 source required');
let s=raw.toString('utf8').replace(/\r\n/g,'\n');
function rep(a,b){assert.equal(s.split(a).length,2,'anchor '+a.slice(0,100));s=s.replace(a,()=>b)}
rep("const ENGINE='1.1.0',","const ENGINE='1.1.1-candidate',");
rep("let current=u.readState(root),child=null,stopping=false,checking=false,restartTimer,updateTimer,trial=null,failedVersion='',failUntil=0;","let current=u.readState(root),child=null,stopping=false,checking=false,restartTimer,updateTimer,trial=null,failedVersion='',failUntil=0;\nconst leases920=new WeakMap(),crypto920=require('node:crypto');\nfunction currentLease920(p,l){return child===p&&!stopping&&!trial&&p.connected&&current===l.version&&u.readState(root)===l.version;}\nasync function grant920(p){const l=p&&leases920.get(p);if(!l||!l.ready||l.granted||l.checking||!currentLease920(p,l))return;l.checking=true;try{if(!l.healthy)l.healthy=await healthy(p,l.version);if(!l.healthy||!currentLease920(p,l))return;l.granted=true;p.send({kind:'ranking-capability-commit-920',version:l.version,token:l.token,pid:p.pid},err=>{if(err)l.granted=false;});}catch{}finally{l.checking=false;}}");
rep("function launch(version){if(stopping)return;const p=spawn(process.execPath,","function launch(version){if(stopping)return;const token920=crypto920.randomBytes(32).toString('hex');const p=spawn(process.execPath,");
rep("env:{...process.env,RANKING_DATA_DIR:data},stdio:","env:{...process.env,RANKING_DATA_DIR:data,RANKING_CAPABILITY_LEASE920:token920,RANKING_CAPABILITY_VERSION920:version},stdio:");
rep("child=p;const ended=","child=p;const lease={token:token920,version,ready:false,healthy:false,granted:false,checking:false};leases920.set(p,lease);p.on('message',msg=>{if(msg?.kind!=='ranking-capability-ready-920'||msg.token!==lease.token||msg.version!==lease.version||msg.pid!==p.pid||child!==p||stopping)return;lease.ready=true;void grant920(p);});const ended=");
rep("if(p.connected)p.send('ranking-shutdown',err=>","if(p.connected){const l=leases920.get(p);if(l)p.send({kind:'ranking-capability-revoke-920',token:l.token,version:l.version,pid:p.pid},()=>{});p.send('ranking-shutdown',err=>");
rep("catch{}});else p.kill();","catch{}});}else p.kill();");
rep("u.activate(root,version);current=version;failedVersion='';","u.activate(root,version);current=version;const l=leases920.get(p);if(l)l.healthy=true;failedVersion='';");
rep("finally{trial=null;checking=false;if(!stopping&&!disabled)","finally{trial=null;checking=false;if(!stopping)void grant920(child);if(!stopping&&!disabled)");
fs.writeFileSync(output,s,{flag:'wx'});console.log('Exact 1.1.0 supervisor -> isolation candidate generated');
