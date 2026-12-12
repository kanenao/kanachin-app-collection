'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{DatabaseSync}=require('node:sqlite');
const {normalize,openSupplement,importHistory,combinedRankings}=require('../tools/nico-history-backfill.cjs');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nico-history-')),db=openSupplement(dir),official=new DatabaseSync(':memory:'),now=Date.now(),at=now-7200000;
const row=(id,owner='user:1',gift=20,advertising=100)=>({id,owner,name:'fixture',startedAt:at-3600000,endedAt:at,observedAt:at+1000,gift,advertising,source:'https://nicodb.net/streamer/'+owner.slice(5)});
const input=rows=>({schema:1,source:'nicodb.net',rows});
try{
 official.exec('CREATE TABLE programs(id TEXT PRIMARY KEY,owner TEXT,points INTEGER,first_at INTEGER,last_at INTEGER); CREATE TABLE ad_program300(id TEXT PRIMARY KEY,owner TEXT,name TEXT,points INTEGER,first_at INTEGER,last_at INTEGER)');
 official.prepare('INSERT INTO programs VALUES(?,?,?,?,?)').run('lv123456','user:1',0,at,at);
 official.prepare('INSERT INTO ad_program300 VALUES(?,?,?,?,?,?)').run('lv123456','user:1','official',50,at,at);
 official.prepare('INSERT INTO programs VALUES(?,?,?,?,?)').run('lv123459','user:2',10,at,at);
 assert.throws(()=>importHistory(db,input([row('lv123456')]),{now}));
 const rows=[row('lv123456'),row('lv123457'),row('lv123458','user:1',null,80),row('lv123459'),{...row('lv123460'),endedAt:now+1000},row('lv123461'),row('lv123461','user:2'),row('lv123462','user:1',10,0)];
 const a=importHistory(db,input(rows),{now,authorized:true});assert.equal(a.accepted,5);assert.equal(a.rejected,2);
 const again=importHistory(db,input(rows),{now,authorized:true});assert.equal(again.accepted,0);
 let gift=combinedRankings(official,db,'gift'),ad=combinedRankings(official,db,'advertising');
 assert.equal(gift.find(r=>r.owner==='user:1').points,30);assert.equal(ad.find(r=>r.owner==='user:1').points,230);assert.equal(ad[0].officialPoints,50);assert.equal(ad[0].supplementPoints,180);
 assert.equal(gift.find(r=>r.owner==='user:2').points,10);
 official.prepare('INSERT INTO ad_program300 VALUES(?,?,?,?,?,?)').run('lv123457','user:1','official',60,at,at);
 ad=combinedRankings(official,db,'advertising');assert.equal(ad[0].points,190);assert.equal(ad[0].supplementPoints,80);
 assert.equal(normalize({...row('lv123456'),source:'https://other.example/'},now),null);
 assert.equal(normalize({...row('lv123456'),gift:-1},now),null);
 assert.equal(normalize({...row('lv123456'),gift:null,advertising:null},now),null);
 console.log('Nico historical backfill: official zero and priority, cross-metric owner protection, deduplication, ended-only, missing values and repeat import passed');
}finally{official.close();db.close();fs.rmSync(dir,{recursive:true,force:true});}
