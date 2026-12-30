'use strict';
// Real 1.4.2 board module extraction fixture. NEVER use a production DB.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto');
const {BoardServiceProof,canonical}=require('./board-service.cjs');
const candidateFile=process.argv[2];
const exact=fs.readFileSync(candidateFile);
assert.equal(crypto.createHash('sha256').update(exact).digest('hex'),'c88672a040fdc3020d2665134e6973910bbb9d207428003ecad2c40636e66f8b');
const src=JSON.parse(exact).files['live-stats.cjs'];
const start="const moduleBoard600=(()=>{const module={exports:{}};",end="\nreturn module.exports})();";
const startAt=src.indexOf(start);assert.ok(startAt>=0);const endAt=src.indexOf(end,startAt);assert.ok(endAt>startAt);
const board=Buffer.from(src.slice(startAt+start.length,endAt)+'\n');
const key=crypto.generateKeyPairSync('ed25519'),secret=crypto.randomBytes(32).toString('hex');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'board-modular-proof-'));
const service=new BoardServiceProof({dir:path.join(dir,'staging'),filename:path.join(dir,'board-v1.sqlite'),key:key.publicKey,secret,timeout:3000});
function pack(bytes,sequence){let m={service:'board',abi:1,sequence,sha256:crypto.createHash('sha256').update(bytes).digest('hex')};m.signature=crypto.sign(null,canonical(m),key.privateKey).toString('base64');return [m,bytes];}
function envelope(action,payload={}){const body=JSON.stringify({action,payload}),time=String(Date.now()),nonce=crypto.randomUUID();const sig=crypto.createHmac('sha256','kanachin:board-relay:v1:'+secret).update(time+'\n'+nonce+'\n'+body).digest('hex');return [{ 'x-board-time':time,'x-board-nonce':nonce,'x-board-signature':sig },body];}
const call=(action,p)=>service.call(...envelope(action,p));
const server=http.createServer((req,res)=>{if(req.url==='/ranking'){res.end(JSON.stringify({pid:process.pid,ok:true}));return;}res.statusCode=404;res.end();});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/ranking';
 let samples=0,failures=0,stop=false;const probe=(async()=>{while(!stop){try{const r=await fetch(url),x=await r.json();assert.equal(x.pid,process.pid);assert.equal(x.ok,true);samples++;}catch{failures++;}await new Promise(r=>setTimeout(r,15));}})();
 try{
  await service.install(...pack(board,1));assert.deepEqual(service.status(),{state:'ready',sequence:1});const oldPid=service.child.pid;
  const actor='a'.repeat(64),bucket='b'.repeat(64);
  await call('new',{actor,bucket,category:'talk',title:'Test fixture',body:'Fixture body'});
  const queue=await call('admin',{admin:true,action:'queue'});assert.equal(queue.pending.length,1);
  await call('admin',{admin:true,action:'approve',id:queue.pending[0].id});
  const replay=envelope('health');await service.call(...replay);await assert.rejects(service.call(...replay),e=>e.status===429);
  const wrong=envelope('health');wrong[0]['x-board-signature']='0'.repeat(64);await assert.rejects(service.call(...wrong),e=>e.status===401);
  const second=Buffer.concat([board,Buffer.from('\n// independent revision two\n')]);
  const bad=pack(second,2);bad[0].signature='A'.repeat(86)+'==';await assert.rejects(service.install(...bad));assert.equal(service.child.pid,oldPid);
  const invalid=Buffer.from('throw Error("preflight fails");');await assert.rejects(service.install(...pack(invalid,2)));assert.equal(service.child.pid,oldPid);assert.equal(service.status().sequence,1);
  const changing=service.install(...pack(second,2));await changing;assert.notEqual(service.child.pid,oldPid);assert.deepEqual(service.status(),{state:'ready',sequence:2});
  await assert.rejects(service.call(...replay),e=>e.status===429);
  const content=await call('thread',{id:queue.pending[0].thread_id,actor,bucket});assert.equal(content.posts[0].body,'Fixture body');
  const currentPid=service.child.pid;
  // Valid signed candidate succeeds against disposable DB but fails in live start.
  // Test only exception injected before opening the durable fixture DB.
  const fault=Buffer.concat([board,Buffer.from('\nif(process.argv[2]==="serve") throw Error("start fails");\n')]);
  await assert.rejects(service.install(...pack(fault,3)));
  assert.deepEqual(service.status(),{state:'ready',sequence:2});assert.notEqual(service.child.pid,currentPid);
  const preserved=await call('thread',{id:queue.pending[0].thread_id,actor,bucket});assert.equal(preserved.posts[0].body,'Fixture body');
  await assert.rejects(service.install(...pack(board,1)));
  console.log('Real 1.4.2 board data, replay protection, signature rejection, preflight rejection, child-only upgrade and rollback passed.');
 }finally{stop=true;await probe;await service.close();await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});}
 assert.equal(failures,0);assert.ok(samples>5);console.log('Core rank fixture continuous HTTP 200 samples:',samples,'; failures:',failures);
})().catch(e=>{console.error(e);process.exitCode=1});
