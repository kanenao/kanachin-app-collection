'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {normalizeDraft,readDrafts,review,renderReview}=require('../tools/live-ai-review.cjs');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'live-ai-review-')),now=1000000;
const d={kind:'ai-draft',publication:'review-required',platform:'nico',id:'lv123456',key:'nico|lv123456|800000',startedAt:800000,observedAt:now-2000,generatedAt:now-1000,title:'配信 & "テスト"',summary:'番組タイトルのみの観測',reason:'観測データのみ',model:'qwen',scope:'metadata-only',references:[{field:'title',source:'番組タイトル'}]};
function write(rows,status='ok'){fs.writeFileSync(path.join(dir,'live-ai-drafts.json'),JSON.stringify({schema:1,publication:'review-required',sourceStatus:status,checkedAt:now,drafts:rows}));}
try{
 write([d]);const [r]=readDrafts(dir,now);a.equal(r.source,'https://live.nicovideo.jp/watch/lv123456');a.match(r.reviewId,/^[a-f0-9]{64}$/);a.match(renderReview(dir,now),/配信 &amp; &quot;テスト&quot;/);a.match(renderReview(dir,now),/タイトル・数値のみ/);
 a.equal(normalizeDraft({...d,summary:'<script>alert(1)</script>'},now),null);a.equal(normalizeDraft({...d,id:'../../test'},now),null);a.equal(normalizeDraft(d,now+300001),null);a.deepEqual(readDrafts(dir,now+90001),[]);
 write([d,d]);a.deepEqual(readDrafts(dir,now),[]);write([d],'unavailable');a.deepEqual(readDrafts(dir,now),[]);write([d]);
 a.throws(()=>review(dir,r.reviewId,'approve',{now,summary:'<script>'}));write([{...d,summary:'新しい分析'}]);a.throws(()=>review(dir,r.reviewId,'approve',{now}));write([d]);a.equal(review(dir,r.reviewId,'approve',{now,summary:'管理者が確認した要約'}).publication,'private-reviewed');a.throws(()=>review(dir,r.reviewId,'approve',{now}));a.match(renderReview(dir,now),/approve/);a.equal(review(dir,r.reviewId,'revoke',{now:now+1}).decision,'revoke');
 write([{...d,summary:'別の分析'}]);const [r2]=readDrafts(dir,now);a.notEqual(r2.reviewId,r.reviewId);a.equal(review(dir,r2.reviewId,'reject',{now}).decision,'reject');a.throws(()=>review(dir,r2.reviewId,'revoke',{now}));
 const state=JSON.parse(fs.readFileSync(path.join(dir,'live-ai-review.json'),'utf8'));a.equal(state.records.length,2);a.equal(state.records[0].summary,'管理者が確認した要約');a.equal(state.records[0].decision,'revoke');a.equal(state.records[1].publication,'private-reviewed');a.equal(fs.existsSync(path.join(dir,'live-ai-review.json.lock')),false);
 console.log('AI review: escaping, freshness, revision identity, approval, correction, rejection, revocation and private persistence passed');
}finally{fs.rmSync(dir,{recursive:true,force:true});}
