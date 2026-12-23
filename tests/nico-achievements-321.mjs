import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {parseNicoAchievements321,fetchNicoAchievements321,createHomeAchievements321} from '../rankings/nico-achievements-321.mjs';
import home from '../rankings/home-archive.cjs';
const now=Date.parse('2026-12-23T22:58:00+09:00'),id='u85573471',uid=85573471;
const row=(id,key,name,value=null,date='2026-12-21T00:00:00+09:00',extra={})=>({id,user_id:uid,result_value:value,achieved_at:date,achievement:{key,name,related_url:'https://blog.nicovideo.jp/niconews/16877',group_keys:['nicolive_group','event_group']},content:{private:'must not save'},...extra});
const entries=[row(1,'nicovideo_live_xmas_award_202612','ニコニコ聖夜のクリスマスプレゼント 受賞','10位'),row(2,'nicolive_kouhaku_gift_red_annual_award_202611','紅白歌枠合戦2026 年間ランキング 入賞','1位','2026-11-30T00:00:00+09:00'),row(3,'nicolive_kouhaku_gift_red_score_90000pt_achieve_202611','紅白歌枠合戦2026 スコア 90,000 達成'),row(4,'nicovideo_live_nabe_speed_score_1000000pt_achieve_202611','イベント スコア1,000,000 スピードランキング 受賞','19位'),row(5,'nicolive_ingot_supporter_202609','公式イベント トップサポーター','3位'),row(6,'event_rank_join','別イベント 参加','83位'),row(7,'nicolive_nominee','ニコ生アワード ノミネート')];
const raw=(rows,total)=>({meta:{status:200},data:{user_achieved_histories:rows,total_count:total}});
const fixture=raw(entries,153),d=parseNicoAchievements321(fixture,id,1,now);
assert.equal(d.rows.length,7);assert.equal(d.hasNext,true);assert.equal(d.officialTotal,153);assert.equal(d.rows[0].rank,10);assert.equal(d.rows[1].rank,1);assert.equal(d.rows[2].threshold,90000);assert.equal(d.rows[2].rank,null);assert.equal(d.rows[3].category,'speed');assert.equal(d.rows[3].threshold,1000000);assert.equal(d.rows[4].category,'supporter');assert.equal(d.rows[5].category,'participation');assert.equal(d.rows[6].category,'other');assert.ok(!JSON.stringify(d).includes('private'));
assert.equal(parseNicoAchievements321(raw([{...entries[0],user_id:123}],1),id,1,now),null);
assert.equal(parseNicoAchievements321(raw([entries[0],entries[0]],2),id,1,now).rows.length,1);
assert.equal(parseNicoAchievements321(raw([{...entries[0],achievement:{...entries[0].achievement,related_url:'https://evil.example/'}}],1),id,1,now).rows[0].url,null);
const fetcher=async (url,opt)=>{assert.equal(new URL(url).hostname,'mjk.nicovideo.jp');assert.equal(opt.redirect,'error');assert.equal(opt.headers['X-Frontend-Id'],'6');assert.equal(opt.headers['X-Requested-With'],'https://www.nicovideo.jp');assert.equal(opt.headers.cookie,undefined);return Response.json(fixture);};
assert.equal((await fetchNicoAchievements321(id,1,{fetcher,now})).rows.length,7);
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'achievement321-'));let db=home.sqliteArchive308(dir),clock=now,requests=0;
try{
 let service=createHomeAchievements321(db,{clock:()=>clock,fetcher:async(...args)=>{requests++;return fetcher(...args);}});
 assert.equal((await service.read(id,1)).storage,'home');assert.equal((await service.read(id,1)).rows.length,7);assert.equal(requests,1);
 db.close();db=home.sqliteArchive308(dir);service=createHomeAchievements321(db,{clock:()=>clock,fetcher:async()=>{throw Error('offline');}});
 assert.equal((await service.read(id,1)).rows.length,7);clock+=7200000;let saved=await service.read(id,1);assert.equal(saved.stale,true);assert.equal(saved.checkedAt,now);assert.equal((await db.storage.list({prefix:'nico-achievement-record-321:'+id+':'})).size,7);
 assert.equal((await service.read('c123',1)).status,'error');
}finally{db.close();fs.rmSync(dir,{recursive:true,force:true});}
if(process.env.NICO_ACHIEVEMENT_ACTUAL){
 const a=parseNicoAchievements321(JSON.parse(fs.readFileSync(process.env.NICO_ACHIEVEMENT_ACTUAL)),id,1,now),b=parseNicoAchievements321(JSON.parse(fs.readFileSync(process.env.NICO_ACHIEVEMENT_ACTUAL2)),id,2,now);
 assert.equal(a.rawCount+b.rawCount,153);assert.equal(a.rows.length+b.rows.length,77);assert.equal(new Set([...a.rows,...b.rows].map(r=>r.id)).size,77);assert.equal(b.hasNext,false);
 console.log('Actual official API replay: 153 records / 77 events / two exact-user pages');
}
console.log('Official achievement parser, distinct categories, identity, private-field stripping, home SQLite and offline persistence PASS');
