'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{createEndedEvents318,catalog318,articleKeys318,detail318,page318}=require('../rankings/ended-events-318.cjs');
(async()=>{
 const now=Date.parse('2026-12-23T22:30:00+09:00'),start=new Date(now-86400000).toISOString(),end=new Date(now-3600000).toISOString(),key='202611-kohaku-aka',url='https://blog.nicovideo.jp/niconews/15102';
 const catalog={meta:{status:200},data:{eventBanners:[{id:1,currentStatus:'ENDED',displayName:'紅白史料',links:{url},schedule:{endTime:end},images:[]},{id:2,currentStatus:'ACTIVE',links:{url},schedule:{endTime:end}}]}};
 const detail={meta:{status:200},data:{key,title:'紅白史料',entry_item_type:'user',detail_url:url,voting_start_at:start,voting_end_at:end,result_status:'finished',score_rules:[{score_source_key:'nicoad_nage_agv',score_rate:1}]}};
 assert.equal(catalog318(catalog,now).length,1);assert.deepEqual(articleKeys318('https://audition.nicovideo.jp/web-components/entries/ranking.js?key='+key),[key]);
 assert.equal(detail318(detail,{key,url},now).final,true);assert.equal(detail318({...detail,data:{...detail.data,result_status:'working'}},{key,url},now).final,false);assert.equal(detail318({...detail,data:{...detail.data,entry_item_type:'team'}},{key,url},now),null);
 const p1=Array.from({length:100},(_,i)=>({item_id:String(1000+i),rank:i+1,item_type:'user',status:'enable',total_score:500-i,name:'配信 '+i})),p2=[{item_id:'1200',rank:101,item_type:'user',status:'enable',total_score:100,name:'最後の参加者'}];
 assert.equal(page318({meta:{status:200},data:{entry_items:[...p1.slice(0,1),{item_id:'10',rank:2,item_type:'team',status:'enable',total_score:90}],total_count:2}}).partial,true);
 const m=await import('../rankings/creator-gifts.mjs'),map=new Map();
 const storage={async get(k){return Array.isArray(k)?new Map(k.filter(x=>map.has(x)).map(x=>[x,map.get(x)])):map.get(k)},async put(k,v){if(typeof k==='string')map.set(k,structuredClone(v));else for(const [a,b] of Object.entries(k))map.set(a,structuredClone(b));},async list(o){return new Map([...map.entries()].filter(([k])=>k.startsWith(o.prefix||'')&&(!o.startAfter||k>o.startAfter)&&(!o.end||k<o.end)).sort((a,b)=>o.reverse?b[0].localeCompare(a[0]):a[0].localeCompare(b[0])).slice(0,o.limit||1000));}};
 const requests=[],db={storage,tx:fn=>fn(storage)},all={...m,giftSummaryRecords304:b=>b.observations,saveGiftDetails304:async()=>{},saveCreatorDirectory307:async()=>{}};
 const fetcher=async u=>{requests.push(u);if(u.includes('event-banners'))return Response.json(catalog);if(u===url)return new Response('https://audition.nicovideo.jp/web-components/entries/ranking.js?key='+key);if(u.endsWith('/'+key))return Response.json(detail);if(u.includes('rankings?limit=100&page=')){assert.ok(u.includes('fixed_result=true'));return Response.json({meta:{status:200},data:{entry_items:u.includes('page=1')?p1:p2,total_count:101}});}throw Error('unexpected request '+u);};
 let clock=now,job=createEndedEvents318(db,all,{fetcher,clock:()=>clock});
 for(let i=0;i<12;i++){clock+=60001;await job.pump(clock);if(i===3)job=createEndedEvents318(db,all,{fetcher,clock:()=>clock});}
 assert.equal(requests.filter(u=>u.includes('rankings?')).length,2);assert.equal((await job.health()).stored,101);
 const user=await m.readCreatorGifts302(storage,'u1200',null,clock);assert.equal(user.current.length,0);assert.equal(user.rows[0].finalRank,101);assert.equal(user.rows[0].period,'ended');assert.equal(m.validGiftCursor302('u1200','creator-gift-event-302:u1200:'+key),true);
 const {sqliteArchive308}=require('../rankings/home-archive.cjs'),os=require('node:os'),path=require('node:path'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'ended318-'));
 let sql=sqliteArchive308(dir);try{
  const modules=Object.assign({},m,await import('../rankings/creator-gift-archive.mjs'),await import('../rankings/creator-search.mjs'));
  let sqlJob=createEndedEvents318(sql,modules,{fetcher,clock:()=>clock});
  for(let i=0;i<12;i++){clock+=60001;await sqlJob.pump(clock);if(i===3){sql.close();sql=sqliteArchive308(dir);sqlJob=createEndedEvents318(sql,modules,{fetcher,clock:()=>clock});}}
  const d=await modules.readCreatorGifts302(sql.storage,'u1200',null,clock),records=await modules.readGiftDetails304(sql.storage,'u1200',null,'event'),search=await modules.searchCreatorDirectory307(sql.storage,'nico','1200');
  assert.equal(d.rows[0].finalRank,101);assert.equal(d.current.length,0);assert.equal(records.records[0].final,true);assert.equal(search.rows[0].id,'u1200');assert.equal((await sqlJob.health()).stored,101);
 }finally{sql.close();fs.rmSync(dir,{recursive:true,force:true});}
 if(process.env.NICO_EVENT_ACTUAL){
  const raw=JSON.parse(fs.readFileSync(process.env.NICO_EVENT_ACTUAL,'utf8'));assert.equal(catalog318(raw,now).length,13);
  const d=JSON.parse(fs.readFileSync('/tmp/nico-ended317/final-2','utf8'));assert.equal(detail318(d,{key:d.data.key,url:d.data.detail_url},now).final,true);
  const r=page318(JSON.parse(fs.readFileSync('/tmp/nico-ended317/final-3','utf8')));assert.equal(r.rows.length,100);assert.equal(r.total,372);console.log('Real official finalized event replay: first 100 of 372');
 }
 console.log('End-only archive, final flag, no teams, restart pagination beyond 100 and creator-only Kohaku passed');
})().catch(e=>{console.error(e);process.exitCode=1});
