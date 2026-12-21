'use strict';
// AI newspaper / articles: deterministic article text, one edition （号） per
// fresh batch, private preview front page, and the reviewed-publication
// round trip (export -> exact article check on the public API).
const assert=require('node:assert/strict');
const {evidence,validateDraft,buildArticle,buildEdition,newspaperDraft}=require('../tools/live-ai-analysis.cjs');
const {createAnalysisQueue}=require('../tools/live-ai-queue.cjs');
const {buildPreview}=require('../tools/live-ai-preview.cjs');
const {reviewCandidates,exportApproved}=require('../tools/live-ai-approved-export.cjs');
const now=1800000000000;
const mkDraft=(platform,id,title,observedAt,scores,extra={})=>validateDraft({
 summary:extra.summary||'取得数値の要約です。',reason:extra.reason||'観測した数値の変化',
 scores:{content:null,comments:null,interaction:null,viewers:null,change:null,support:null,...scores},
 references:extra.references||['title']
},evidence({platform,id,title,observedAt,startedAt:observedAt-60000,stale:false,metrics:{commentDelta:10,viewers:100,viewerDelta:5,...(extra.metrics||{})}},now),'test',observedAt);
const draftA=mkDraft('kick','alpha','番組アルファ',now,{comments:10,viewers:12}); // viewers ratio .8 > comments .5
const draftB=mkDraft('nico','lv22222','番組ベータ',now-60000,{comments:18});
const draftC=mkDraft('kick','gamma','番組ガンマ',now-30000,{comments:5});
assert.ok(draftA&&draftB&&draftC);

// --- Article: deterministic templates, no invented facts ---
const artA=buildArticle(draftA,now),artA2=buildArticle(draftA,now);
assert.deepEqual(artA,artA2);
assert.equal(artA.kind,'ai-news-draft');assert.equal(artA.publication,'review-required');
assert.equal(artA.headline,'番組分析｜番組アルファ');assert.equal(artA.lede,draftA.summary);assert.equal(artA.body,draftA.summary);
assert.equal(artA.category,'視聴者');assert.equal(artA.section,'Kick');assert.equal(artA.platform,'kick');
assert.equal(artA.paragraphs.length,4);
assert.equal(artA.paragraphs[0],draftA.summary);assert.equal(artA.paragraphs[1],draftA.reason);
assert.equal(artA.paragraphs[2],'評価項目：コメント 10/20 ／ 視聴者 12/15（合計 22/35点・参考評価）');
assert.match(artA.paragraphs[3],/タイトルと取得済み数値のみ。実際の映像・発言は観測していません ／ 観測 2027-/);
assert.equal(artA.source,'https://kick.com/alpha');
// Backward-compatible newspaperDraft keeps the old fields and validity window.
const legacy=newspaperDraft(draftA,now);
assert.equal(legacy.publication,'review-required');assert.equal(legacy.body,draftA.summary);assert.equal(newspaperDraft(draftA,now+300001),null);
// A draft whose stored points no longer match its scores cannot become an article.
assert.equal(buildArticle({...draftA,points:99},now),null);
assert.equal(buildArticle({...draftA,references:[]},now),null);
assert.equal(buildArticle(null,now),null);

// --- Edition: lead is the latest observation (points are never compared
// --- across coverage/model), dedup by session key, stale articles excluded.
const artB=buildArticle(draftB,now),artC=buildArticle(draftC,now);
const edition=buildEdition([artB,artA,artC,artA],now);
assert.equal(edition.kind,'ai-newspaper-edition');assert.equal(edition.total,3);
assert.equal(edition.lead.id,'alpha'); // newest observedAt, despite B scoring more within its own coverage
assert.deepEqual(edition.articles.map(a=>a.id),['alpha','gamma','lv22222']);
assert.deepEqual(edition.sections,[{platform:'nico',section:'ニコニコ生放送',count:1},{platform:'kick',section:'Kick',count:2}]);
assert.deepEqual(edition.digest,['番組分析｜番組アルファ','番組分析｜番組ガンマ','番組分析｜番組ベータ']);
assert.equal(edition.expiresAt,now+300000);assert.match(edition.dateLabel,/年/);
assert.equal(buildEdition([],now),null);
assert.equal(buildEdition([buildArticle(draftB,now-300000)],now),null); // expired article only
assert.equal(buildEdition('bad',now),null);

(async()=>{
 // --- Queue view carries the edition built from the same drafts ---
 let t=now;const raw={summary:'取得値の要約',reason:'コメント観測',scores:{content:null,comments:12,interaction:null,viewers:null,change:null,support:null},references:['commentDelta']};
 const q=createAnalysisQueue({enabled:true,model:'test',clock:()=>t,minGapMs:5000,run:async i=>({status:'draft',draft:validateDraft(raw,evidence(i,t),'test',t)})});
 const input=(platform,id,title)=>({platform,id,title,observedAt:t,startedAt:now-60000,stale:false,metrics:{commentDelta:12}});
 assert.equal(q.replace([input('kick','a','紙面テストA'),input('nico','lv12345','紙面テストB')],t),true);
 await q.tick();t+=5000;q.replace([input('kick','a','紙面テストA'),input('nico','lv12345','紙面テストB')],t);await q.tick();
 const view=q.view();
 assert.ok(view.edition);assert.equal(view.edition.total,2);assert.equal(view.edition.news?.length??view.news.length,2);
 assert.equal(view.news[0].paragraphs.length,4);

 // --- Private preview front page: masthead, lead article, digest ---
 const previewView={schema:1,publication:'review-required',sourceStatus:'ok',checkedAt:now,lastGood:now,model:'test',drafts:[draftB,draftA,draftC]};
 const html=buildPreview(previewView,now);
 assert.ok(html.includes('AI新聞｜'));assert.ok(html.includes('トップ記事'));
 assert.ok(html.includes('番組分析｜番組アルファ'));assert.ok(html.indexOf('番組分析｜番組アルファ')<html.indexOf('番組分析｜番組ベータ'));
 assert.ok(html.includes('見出し一覧'));assert.ok(html.includes('実際の映像・発言は観測していません'));
 assert.ok(html.includes('管理者確認前の下書き'));assert.ok(!html.includes('<script>alert'));
 const xss=buildPreview({...previewView,drafts:[{...draftA,title:'<img src=x onerror=alert(1)>'}]},now);
 assert.ok(xss.includes('&lt;img'));assert.ok(!xss.includes('<img src=x'));
 assert.ok(!buildPreview({...previewView,sourceStatus:'unavailable'},now).includes('番組分析｜番組アルファ'));
 assert.ok(!buildPreview(previewView,now+90001).includes('番組分析｜番組アルファ'));

 // --- Approved export carries the exact article; public API verifies it ---
 const candidates=reviewCandidates(previewView,now);
 assert.equal(candidates.length,3);
 const candA=candidates.find(c=>c.id==='alpha');
 assert.equal(candA.article.headline,'番組分析｜番組アルファ');assert.equal(candA.article.paragraphs.length,4);
 const approvals={schema:1,approvals:candidates.map(c=>({digest:c.digest,approvedAt:now}))};
 const exported=exportApproved(previewView,approvals,now);
 assert.equal(exported.rows.length,3);
 const {validateApproved}=await import('../rankings/reviewed-ai.mjs');
 const publicDoc={schema:1,publication:'human-reviewed',generatedAt:now,expiresAt:now+90000,rows:exported.rows};
 const validated=validateApproved(publicDoc,now);
 assert.ok(validated);assert.equal(validated.rows.length,3);
 const vA=validated.rows.find(r=>r.id==='alpha');
 assert.deepEqual(vA.article,candA.article);
 // One altered paragraph character must fail public validation.
 const tamperedRows=exported.rows.map(r=>r.id==='alpha'?{...r,article:{...r.article,paragraphs:[...r.article.paragraphs.slice(0,3),'盛られた本文']}}:r);
 assert.equal(validateApproved({...publicDoc,rows:tamperedRows},now),null);
 // Changing the draft summary changes the article, so the old approval digest no longer matches.
 const changedView={...previewView,drafts:[{...draftA,summary:'別の要約です。'},draftB,draftC]};
 assert.notEqual(reviewCandidates(changedView,now).find(c=>c.id==='alpha').digest,candA.digest);
 assert.equal(exportApproved(changedView,approvals,now).rows.some(r=>r.id==='alpha'),false);
 console.log('AI newspaper/articles: article templates, edition lead/dedup/sections, queue edition, preview front page (escaping/expiry), approved article round-trip and tamper rejection passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
