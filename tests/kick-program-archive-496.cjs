'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{DatabaseSync}=require('node:sqlite'),crypto=require('node:crypto');
const {createKickArchive496}=require('../rankings/kick-program-archive-496.cjs');
const now=Date.now(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'kick-archive-496-'));
try{
 const db=new DatabaseSync(path.join(dir,'ranking-public-archive-v1.sqlite'));db.exec('CREATE TABLE archive_records(k TEXT PRIMARY KEY,v TEXT NOT NULL)');
 const put=db.prepare('INSERT INTO archive_records(k,v) VALUES (?,?)');for(let i=0;i<65;i++){const id='stream'+i,at=now-(i+1)*60000;put.run('creator-record-292:kick:u'+(i+1)+':'+at,JSON.stringify({platform:'kick',creator:'u'+(i+1),program:id,slug:id,name:'配信者'+i,title:i===10?'検索できる番組':'配信'+i,startedAt:at,lastSeen:now-1000,privateToken:'must-not-leak'}));}
 put.run('creator-record-292:nico:u1:123',JSON.stringify({platform:'nico',title:'ニコニコだけ',startedAt:now}));db.close();
 const read=createKickArchive496(dir,()=>now),a=read.list(new URLSearchParams());assert.equal(a.total,65);assert.equal(a.records.length,60);assert.equal(a.records[0].id,'stream0');assert.equal(a.more,true);assert.equal(a.records[0].privateToken,undefined);assert.equal(a.records[0].end,undefined);const b=read.list(new URLSearchParams('page=1'));assert.equal(b.records.length,5);assert.equal(b.more,false);const c=read.list(new URLSearchParams({q:'検索できる番組'}));assert.equal(c.total,1);assert.equal(c.records[0].id,'stream10');assert.equal(read.list(new URLSearchParams('page=-1')),null);assert.equal(read.list(new URLSearchParams({q:'ニコニコだけ'})).total,0);console.log('Kick SQLite archive: 65 records, ordered pages, literal search, no Nico or private fields/guessed end PASS');
 // The new home update retains the Kick read endpoint and normal stills only.
 const release=JSON.parse(fs.readFileSync('live-ranking-updates/v0.5.236.json','utf8'));
 const source=release.files['image-relay.cjs'];
 assert.match(source,/kickArchive496\.list\(u\.searchParams\)/);
 assert.ok(source.includes("schedule('nico-channel-stills'"));
 assert.doesNotMatch(source,/archive446|nico-private-console|nico-local-recording|nico-program-comments|nico-program-archive|startNicoConsole/);
 for(const file of ['worker.js','rankings/v23.html'])assert.doesNotMatch(fs.readFileSync(file,'utf8'),/nico-program-archive|ニコニコ全番組アーカイブ/);
 const bundle=fs.readFileSync('live-ranking-updates/v0.5.230.json'),manifest=JSON.parse(fs.readFileSync('live-ranking-updates/manifest.json','utf8')),obj=JSON.parse(bundle);assert.equal(crypto.createHash('sha256').update(bundle).digest('hex'),'2cb4bdd45290806e5f8d8cd314b3c1fb3056c72dc6ed69ed74f266b5c7fa4cb3');assert.match(manifest.bundle,/^v\d+\.\d+\.\d+\.json$/);const currentBundle=fs.readFileSync('live-ranking-updates/'+manifest.bundle);assert.equal(crypto.createHash('sha256').update(currentBundle).digest('hex'),manifest.sha256);assert.equal(JSON.parse(currentBundle).version,manifest.version);assert.equal(obj.version,'0.5.230');assert.ok(obj.files['image-relay.cjs'].includes('kickArchive496.list(u.searchParams)'));new Function(obj.files['image-relay.cjs']);console.log('Bundle hash and Kick route syntax PASS');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
