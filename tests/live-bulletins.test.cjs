'use strict';
const assert=require('node:assert/strict');
const {buildBulletinFeed}=require('../ranking-research/live-bulletins.cjs');
const now=1800000000000,M=60000;
function pair(id,n,platform='kick',editorialAllowed=true){
 const previous={platform,channelId:id,streamId:'s-'+id,startedAt:now-60*M,at:now-5*M,commentTotal:100,visitorTotal:200};
 return {previous,current:{...previous,at:now,commentTotal:100+n*5,visitorTotal:200+n*10,concurrentViewers:n*100,activeCount:n,activeDefinition:platform==='kick'?'chat-unique-10m':'nico-estimated-active',title:'歌枠？ <script>bad</script>'},editorialAllowed};
}
const a=pair('a',10),b=pair('b',20),c=pair('c',30);
const denied=pair('d',99,'kick',false),noConsent=pair('e',99);delete noConsent.editorialAllowed;
const feed=buildBulletinFeed([a,b,c,denied,noConsent,pair('a',99,'niconico'),null],{now,limit:2});
assert.deepEqual(feed.items.map(x=>x.channelId),['c','b']);
assert.equal(feed.invalidObservations,1);
assert.equal(feed.excludedByEditorialPolicy,2);
assert.equal(feed.groups.kick.eligible,3);
assert.equal(feed.groups.niconico.status,'insufficient');
assert.equal(feed.items[0].publicationStatus,'review-required');
assert.equal(feed.items[0].contentSummary,null);
assert.equal(feed.items[0].summaryStatus,'not-analyzed');
assert.equal(feed.items[0].generation,'deterministic-template');
assert.equal(feed.items[0].metrics[0].value,30);
assert.ok(!feed.items[0].body.includes('歌枠'));
assert.ok(!feed.items[0].headline.includes('<script>'));
assert.deepEqual(buildBulletinFeed([a,b,c],{now:now+4*M}).items,[]);
assert.deepEqual(buildBulletinFeed([a,b,c,{...a,editorialAllowed:false}],{now}).items,[]);
assert.deepEqual(buildBulletinFeed([a,b,c,{...a,current:{...a.current,streamId:'new-s',startedAt:now,at:now+M},editorialAllowed:false}],{now:now+M}).items,[]);
assert.throws(()=>buildBulletinFeed([a],{now,limit:0}));
console.log('Bulletin: fact-only drafts, permissions, withdrawal, missing, stale, per-platform ranking and no content fabrication PASS');
