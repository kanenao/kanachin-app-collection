'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {BASE,INTERVAL,RETRY,canonical,inspect,stageVerifiedEnvelope,SignedFeedsProof}=require('./signed-feeds.cjs');
const keys=crypto.generateKeyPairSync('ed25519'),other=crypto.generateKeyPairSync('ed25519'),key=keys.publicKey.export({type:'spki',format:'pem'}),coreKey=other.publicKey.export({type:'spki',format:'pem'});
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'signed-feed-'));const state={floor:1,version:'1.4.2'};
function signed(service,sequence,bytes,extra={}){
 const m={service,abi:1,sequence,...(service==='core'?{from:'1.4.2',to:'1.4.3'}:{}),sha256:crypto.createHash('sha256').update(bytes).digest('hex'),...extra};
 m.signature=crypto.sign(null,canonical(m),service==='board'?keys.privateKey:other.privateKey).toString('base64');return m;
}
const small=Buffer.from('fixture source'),large=Buffer.alloc(262145,120);
(async()=>{
 try{
  const m2=signed('board',2,small),m3=signed('board',3,small),diff=signed('board',3,Buffer.from('different'));
  process.env.RANKING_OFFLINE_TEST='1';
  stageVerifiedEnvelope({dir,service:'board',manifest:m3,bytes:small,key,state});
  assert.throws(()=>stageVerifiedEnvelope({dir,service:'board',manifest:m2,bytes:small,key,state}));
  assert.throws(()=>stageVerifiedEnvelope({dir,service:'board',manifest:diff,bytes:Buffer.from('different'),key,state}));
  stageVerifiedEnvelope({dir,service:'board',manifest:m3,bytes:small,key,state});
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir,'board-release.json'))).manifest.sequence,3);
  assert.throws(()=>inspect({...m2,download:'https://bad.invalid'},'board',keys.publicKey,state));
  assert.throws(()=>inspect(m2,'board',other.publicKey,state));
  assert.throws(()=>inspect(signed('core',2,small,{from:'1.4.1'}),'core',other.publicKey,state));
  let now=5000,mode='bad-signature',requests=[],stages=0;
  const config={boardKey:key,coreKey,now:()=>now,readBoardState:()=>state,readCoreState:()=>state,stageBoard:()=>{stages++},stageCore:()=>{throw Error('unexpected core stage')},
   fetcher:async(url,opts)=>{
    assert.ok(url.startsWith(BASE));assert.equal(opts.redirect,'error');const name=url.slice(BASE.length);requests.push(name);
    if(name==='core-manifest.json')return new Response('',{status:503});
    if(name==='board-manifest.json'){
     const manifest=mode==='bad-signature'?{...m2,signature:'A'.repeat(86)+'=='}:mode==='oversized'?signed('board',2,large):m2;
     const r=new Response(JSON.stringify(manifest));if(mode==='redirect')Object.defineProperty(r,'redirected',{value:true});return r;
    }
    if(name==='board-v2.cjs')return new Response(mode==='oversized'?large:mode==='wrong-digest'?Buffer.from('bad'):small);
    throw Error('unexpected path')
   }};
  const previous=process.env.RANKING_OFFLINE_TEST;delete process.env.RANKING_OFFLINE_TEST;assert.throws(()=>new SignedFeedsProof(config));process.env.RANKING_OFFLINE_TEST=previous;
  const poll=new SignedFeedsProof(config);
  await poll.tick();assert.equal(requests.filter(x=>x==='board-v2.cjs').length,0);assert.equal(stages,0);assert.equal(poll.latest.board.state,'unavailable');
  let before=requests.length;await poll.tick();assert.equal(requests.length,before);
  for(const bad of ['redirect','oversized','wrong-digest']){mode=bad;now+=RETRY;await poll.tick();assert.equal(poll.latest.board.state,'unavailable');assert.equal(stages,0)}
  mode='ok';now+=RETRY;await poll.tick();assert.equal(poll.latest.board.state,'pending');assert.equal(stages,1);
  before=requests.filter(x=>x==='board-v2.cjs').length;now+=INTERVAL;await poll.tick();assert.equal(requests.filter(x=>x==='board-v2.cjs').length,before);assert.equal(stages,1);
  console.log('Signed feed safety: strict fields, independent trust, redirects, stream size, digest, retry interval, last pending revision and offline gating PASS');
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
