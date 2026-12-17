'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const h=fs.readFileSync('rankings/index.html','utf8'),b=JSON.parse(fs.readFileSync('live-ranking-updates/v0.5.184.json','utf8'));
assert.equal(b.version,'0.5.184');for(const [k,v] of Object.entries(b.files))assert.ok(Buffer.byteLength(v)<=512*1024,k);
for(const x of h.matchAll(/<script(?:\s[^>]*)?>([^]*?)<\/script>/gi))new Function(x[1]);
const a=h.indexOf('function summonKind328('),z=h.indexOf('function summonSetup328(',a);
const f=new Function(h.slice(a,z)+';return {summonKind328,summonVariant334,createSummonQueue328}')();
for(const [name,kind] of [["召喚獣","normal"],["召喚獣 改","kai"],["召喚獣 神（ゴッド）","god"],["5色召喚獣","rainbow"],["赤色召喚獣","red"],["紫召喚獣","purple"],["召喚獣ちびミラー",null]])assert.equal(f.summonKind328({name}),kind);
assert.equal(new Set(['normal','kai','god','rainbow'].map(k=>f.summonVariant334(k).entry)).size,4);
assert.ok(f.summonVariant334('god').duration>f.summonVariant334('kai').duration);
const q=f.createSummonQueue328(),event={name:'5色召喚獣',key:'one',id:'lv123456',point:100,status:'observed',at:100000};q.ingest({status:'ok',events:[event,event]},101000);assert.equal(q.next(101000).kind,'rainbow');assert.equal(q.next(101000),null);
assert.match(h,/frag\.insertBefore\(pair,frag\.querySelector\(':scope > \[data-gn-section272="cumulative-pair302"\]'\)\|\|giftBox\)/);assert.ok(h.includes('gift-board-334'));assert.ok(h.includes('max-width:599px'));assert.ok(h.includes('プレビュー・ランキングに加算しません'));
const d=b.files['details.cjs'],i=d.indexOf('function summonDashboard328('),j=d.indexOf('module.exports.summonDashboard328=',i),w=d.indexOf('// Shared reference board styling;'),m={exports:{}};
const relay335=b.files['image-relay.cjs'],relayModule335={exports:{}};new Function('module',relay335.slice(relay335.indexOf('module.exports.eventBadgeAssets336=')))(relayModule335);
new Function('module','require',d.slice(i,j)+'\nmodule.exports.summonDashboard328=summonDashboard328;\n'+d.slice(w))(m,name=>{assert.equal(name,'./image-relay.cjs');return relayModule335.exports;});
const sample='<head></head><script>function gnPaintAll189(){};giftNewsState180=named180;gnPaintAll189();</script>',out=m.exports.summonDashboard328(sample);
assert.ok(out.includes('gift-board-334'));assert.ok(out.includes('SUMMON_VARIANTS334'));assert.equal(m.exports.summonDashboard328(out),out);for(const x of out.matchAll(/<script[^>]*>([^]*?)<\/script>/gi))new Function(x[1]);
console.log('legacy gift board, summon variant routing, queue and home adapter passed');

// Source image crops and home fallback are identical to GitHub assets.
const badgeA=h.indexOf('function eventBadgeSlot325('),badgeZ=h.indexOf('// END COMMON EVENT BADGE 325',badgeA),select=new Function(h.slice(badgeA,badgeZ)+';return {eventBadgeSlot325,eventBadgeAsset335}')();
assert.equal(select.eventBadgeSlot325('gift',false,true),'member');
assert.equal(select.eventBadgeSlot325('status',false,false,'ended'),'ended');
assert.equal(select.eventBadgeAsset335('gift',false,'normal',false),'gift.webp');
assert.equal(select.eventBadgeAsset335('gift',true,'event',false),'gift-deluxe.webp');
assert.equal(select.eventBadgeAsset335('gift',true,'event',true),'gift.webp');
assert.equal(select.eventBadgeAsset335('other',true,'detail',false),'other-deluxe.webp');
assert.ok(out.includes('HOME_BADGES335'));
const start335=out.indexOf('const HOME_BADGES335='),end335=out.indexOf('function gnPaintAll189(){',start335),home335=new Function(out.slice(start335,end335)+';return {HOME_BADGES335,homeBadgeState335}')();
assert.equal(Object.keys(home335.HOME_BADGES335).length,14);
for(const kind of ['gift','ad','both']){assert.equal(select.eventBadgeAsset335(kind,false,'detail',false),kind+'-deluxe-no-crown.webp');assert.equal(select.eventBadgeAsset335(kind,true,'detail',false),kind+'-deluxe.webp');assert.equal(select.eventBadgeAsset335(kind,false,'detail',true),kind+'.webp');}
for(const [name,raw] of Object.entries(home335.HOME_BADGES335))assert.deepEqual(Buffer.from(raw,'base64'),fs.readFileSync('assets/event-badges-335/'+name));
const now335=1000000,row335={key:'gift',period:'active',userId:'42',rank:1,points:100,at:now335},frame335={niconicoStale:false,niconicoFetchedAt:now335,niconico:[{id:'lv123456',userId:'42'}]},feed335={status:'ok',eventNews:{standings:[row335]}};
assert.equal(home335.homeBadgeState335(feed335,frame335,now335).get('42').live,true);
assert.equal(home335.homeBadgeState335(feed335,{...frame335,niconicoStale:true},now335).get('42').live,false);
assert.equal(home335.homeBadgeState335({...feed335,eventNews:{standings:[row335],endedKeys:['gift']}},frame335,now335).size,0);
assert.equal(home335.homeBadgeState335(feed335,frame335,now335+180001).size,0);
console.log('original WebP assets, conservative badge selection and home status checks passed');
