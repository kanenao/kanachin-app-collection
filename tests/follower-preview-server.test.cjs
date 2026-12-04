'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {createBoardService,readArchive}=require('../ranking-research/follower-preview-server.cjs');
(async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'follower-http-')),file=path.join(dir,'history.json');
 let now=1800000000000,calls=0,service;
 try{
  await fs.writeFile(file,JSON.stringify({schema:1,accounts:[[{platform:'kick',id:'123',count:42,at:now,source:'official-page'}]]}));
  service=createBoardService({load:()=>{calls++;return readArchive(file);},html:'<!doctype html><title>Preview</title>',clock:()=>now});
  const port=await service.start(),base='http://127.0.0.1:'+port;
  const page=await fetch(base+'/');assert.equal(page.status,200);assert.match(await page.text(),/Preview/);
  const a=await fetch(base+'/api/follower-board');assert.equal(a.status,200);assert.equal(a.headers.get('cache-control'),'no-store');assert.equal((await a.json()).boards.kick.total.rows[0].count,42);
  assert.equal((await fetch(base+'/api/follower-board')).status,200);assert.equal(calls,1,'no disk read per request');
  assert.equal((await fetch(base+'/api/follower-board',{method:'POST'})).status,405);
  assert.equal((await fetch(base+'/api/follower-board',{headers:{Origin:'https://other.invalid'}})).status,403);
  const rejected=await new Promise((resolve,reject)=>{http.get(base+'/api/follower-board',{headers:{Host:'other.invalid'}},r=>{r.resume();resolve(r.statusCode);}).on('error',reject)});
  assert.equal(rejected,403);assert.equal((await fetch(base+'/missing')).status,404);
  now+=120001;assert.equal((await fetch(base+'/api/follower-board')).status,503);
  assert.equal(await service.refresh(),true);assert.equal((await fetch(base+'/api/follower-board')).status,200);
  await fs.writeFile(file,'{broken');assert.equal(await service.refresh(),false);assert.equal((await fetch(base+'/api/follower-board')).status,503);
  console.log('Loopback follower API: real HTTP, cache, expiry, corrupt archive, host/origin and method restrictions PASS');
 }finally{if(service)await service.close();await fs.rm(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1});
