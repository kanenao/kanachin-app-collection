'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const stage=process.env.EDITORIAL551_STAGE;if(!stage)throw Error('candidate path required');
// The integration server owns open SQLite handles. The parent cleans its private fixture after process exit on Windows.
if(!process.env.EDITORIAL551_FIXTURE_DIR){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'editorial551-'));try{require('node:child_process').execFileSync(process.execPath,[__filename],{stdio:'inherit',env:{...process.env,EDITORIAL551_FIXTURE_DIR:dir}});}finally{fs.rmSync(dir,{recursive:true,force:true});}process.exit(0);}
const dir=process.env.EDITORIAL551_FIXTURE_DIR,{createDiskFrameHistory168}=require(path.join(stage,'details.cjs'));let now=Date.now(),start=now-600000;
process.env.RANKING_DATA_DIR=dir;process.env.RANKING_OFFLINE_TEST='1';
const {createEditorialSummary551}=require(path.join(stage,'image-relay.cjs')),summary551=createEditorialSummary551({clock:()=>now,dir});
const store=createDiskFrameHistory168({clock:()=>now,dir,minFree:0,imageType:()=> 'image/png'}),row={id:'lv123456',startedAt:start},other={id:'lv123457',startedAt:start},image=(n,sourceKind)=>({type:'image/png',body:Buffer.from([137,80,78,71,n]),sourceKind});
try{
 a.equal(store.add('niconico',row,image(1,'official-live-thumbnail'),now-180000),true);
 a.equal(store.add('niconico',row,image(2,'unknown'),now-120000),true);
 a.equal(store.add('niconico',row,image(3,'official-channel-thumbnail'),now-60000),true);
 a.equal(store.list('niconico',row).total,3);
 let summary=summary551('niconico',[row,other],now);a.equal(summary.size,2);a.equal(summary.get(row.id).count,2);a.equal(summary.get(row.id).firstAt,now-180000);a.equal(summary.get(row.id).lastAt,now-60000);a.equal(summary.get(other.id).count,0);a.equal(summary.get(other.id).lastAt,null);
 a.equal(summary551('niconico',[{...row,startedAt:start+1}],now).get(row.id).count,0);
 a.equal(summary551('niconico',[row,row],now).size,0);
 a.equal(summary551('niconico',[{...row,held:true}],now).size,0);
 a.equal(summary551('niconico',[row],now).get(row.id).count,2);
 a.equal(store.add('niconico',row,image(4,'official-live-thumbnail'),now),true);
 a.equal(summary551('niconico',[row],now+1000).get(row.id).count,2,'bounded cache rather than query per browser');
 now+=61000;a.equal(summary551('niconico',[row],now).get(row.id).count,3);
 a.equal(store.list('niconico',row).total,4,'no deletion or newly captured frames');
 const server=require(path.join(stage,'server.cjs')),out=server.testOutput('niconico',[{...row,name:'fixture',title:'fixture',visitors:10,visitorsAt:Date.now(),thumbnail:'https://secure-dcdn.cdn.nimg.jp/fixture.jpg'}]);
 a.equal(out.rows[0].editorialThumb551?.start,start);a.equal(out.rows[0].editorialThumb551?.count,3,'existing output contains official summary');

 console.log('Exact candidate SQLite official history counts, source filtering, session/restart, cache and preserved data PASS');
}finally{store.close();}
