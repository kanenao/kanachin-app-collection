'use strict';
const assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite'),{kickArchiveInit236:init,kickArchiveRead236:read,kickStartNews236:starts}=require('./server.cjs');
const now=Date.parse('2026-11-30T01:00:00+09:00'),db=new DatabaseSync(':memory:');
try{
 db.exec('CREATE TABLE receipts(id TEXT PRIMARY KEY,bid INTEGER NOT NULL,kind TEXT NOT NULL,at INTEGER NOT NULL,amount INTEGER NOT NULL,sender TEXT NOT NULL)');
 const put=db.prepare('INSERT OR IGNORE INTO receipts VALUES(?,?,?,?,?,?)');
 put.run('a',123,'kicks.gifted',now-60000,1000,'');put.run('b',123,'channel.subscription.gifts',now-1000,2,'');put.run('c',123,'chat.message.sent',now-1000,1,'hash');init(db);init(db);
 const fx={rate:150,date:'2026-11-29'};let v=read(db,123,fx,now);assert.equal(v.kicks,1000);assert.equal(v.giftSubs,2);assert.equal(v.events,2);assert.equal(v.jpy,2850);
 db.exec('DELETE FROM receipts');put.run('a',123,'kicks.gifted',now-60000,1000,'');put.run('d',123,'kicks.gifted',now,500,'');put.run('e',456,'kicks.gifted',now,300,'');
 v=read(db,123,null,now);assert.equal(v.kicks,1500);assert.equal(v.events,3);assert.equal(v.jpy,null);assert.equal(read(db,456,null,now).giftSubs,null);assert.equal(read(db,789,null,now),null);
 const row={id:'example',kickBroadcasterId:'123',name:'テスト',title:'試験',startedAt:new Date(now-10000).toISOString()};let s=starts([row],now);assert.equal(s.events.length,1);s=starts([row],now+1000,s);assert.equal(s.events.length,1);s=starts([{...row,id:'renamed'}],now+2000,s);assert.equal(s.events.length,1);s=starts([{...row,startedAt:new Date(now+3000).toISOString()}],now+3000,s);assert.equal(s.events.length,2);s=starts([],now+604000,s);assert.equal(s.events.length,0);
}finally{db.close();}
console.log('Kick lifetime gifts, migration, deduplication after cleanup, identity and live start notices passed');
