'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{DatabaseSync}=require('node:sqlite');
const candidate=JSON.parse(fs.readFileSync('live-ranking-updates/v1.4.6.json','utf8'));assert.equal(candidate.version,'1.4.6');const src=JSON.parse(candidate.files['live-stats.cjs'].match(/const homeArchiveModules308=(\{.*?\});\n/)[1])['./gift-usage-338.cjs'];const mod={exports:{}};new Function('require','module','exports',src)(require,mod,mod.exports);const {readNicoSummon911,summonResponse911,createSummonRead911,summonPeriod911}=mod.exports;
(async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'summon911-'));try{
 const archive=new DatabaseSync(path.join(dir,'ranking-public-archive-v1.sqlite'));archive.exec('CREATE TABLE archive_records(k TEXT PRIMARY KEY,v TEXT NOT NULL)');
 const at=Date.UTC(2026,11,31,15),now=at+86400000;
 const row=(key,at,name,filename,creator,points=50000)=>({key:'lv12345:'+key.repeat(24),programId:'lv12345',program:'test',name,kind:'gift',points,at,creator,thumbnail:'https://ir.cdn.nimg.jp/res/nage/thumbnail/'+filename});
 const save=(key,v)=>archive.prepare('INSERT INTO archive_records VALUES(?,?)').run('creator-gift-detail-304:'+key+':gift:'+v.key,JSON.stringify(v));
 let a=row('a',at-1,'召喚獣','bahamut.png','u9');save('u9',a);save('u8',a); // duplicated archive key
 save('u9',row('b',at,'召喚獣','bahamut.png','u9'));
 save('u8',row('c',at+1,'召喚獣ローズ','bahamut_pink.png','u8'));
 save('unknown',row('d',at+2,'召喚獣','bahamut.png',null));
 save('u8',row('e',at+3,'召喚獣','fake.png','u8'));
 save('u8',row('f',at+4,'召喚獣','bahamut.png','u8'));save('u9',row('f',at+4,'召喚獣','bahamut.png','u9'));
 archive.prepare('INSERT INTO archive_records VALUES(?,?)').run('creator-directory-307:nico:u9',JSON.stringify({name:'確認済み配信者'}));archive.close();
 const r=readNicoSummon911(dir,now),all=summonResponse911(r,'all',now),dec=summonResponse911(r,'2026-12',now),jan=summonResponse911(r,'2027-01',now),year=summonResponse911(r,'2027',now);
 assert.equal(all.gifts.reduce((n,g)=>n+g.count,0),4);assert.equal(all.unknownOwnerReceipts,1);assert.equal(all.suppressed,2);assert.equal(dec.gifts[0].count,1);assert.equal(jan.gifts.reduce((n,g)=>n+g.count,0),3);assert.equal(year.gifts.reduce((n,g)=>n+g.count,0),3);assert.equal(jan.recipients.find(x=>x.id==='u9').name,'確認済み配信者');assert.equal(all.recipients.find(x=>x.id==='u9').count,2);assert.equal(summonPeriod911('2027-02',now),null);assert.equal(summonPeriod911('2027-01',now).from,at);
 const read=createSummonRead911(dir,()=>now);await Promise.all(['all','2026-12','2027-01'].map(async key=>{const d=await read(key);assert.equal(d.status,'ok');assert.deepEqual(d.gifts,summonResponse911(r,key,now).gifts);}));
 console.log('summon period JST boundary, duplicate/conflict rejection, worker and shared snapshot pass');
 }finally{fs.rmSync(dir,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1});
