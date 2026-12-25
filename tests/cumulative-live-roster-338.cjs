'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const h=fs.readFileSync('rankings/index.html','utf8'),b=JSON.parse(fs.readFileSync('live-ranking-updates/v0.5.186.json','utf8'));
assert.equal(b.version,'0.5.186');for(const [k,v] of Object.entries(b.files))assert.ok(Buffer.byteLength(v)<=512*1024,k);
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

 // Direct live gift feed linkage: no rank/total triggers, no duplicate across global and per-program feeds.
const receipt=(key,name,at=100000)=>({key,name,at,point:500,status:'observed',id:'lv123456'});
const live=f.createSummonQueue328();
live.ingest({status:'ok',events:[],rows:[]},100000);
const delayed=receipt('delayed','召喚獣（ゴッド）',101000),ordinary=receipt('ordinary','花束',130000);
live.ingest({status:'ok',checkedAt:140000,events:[ordinary],rows:[{id:delayed.id,name:'配信者A',status:'observed',recent:[delayed]}]},140000);
assert.equal(live.next(140000).kind,'god');
live.ingest({status:'ok',events:[delayed],rows:[{id:delayed.id,status:'observed',recent:[delayed]}]},141000);
assert.equal(live.next(141000),null);
const next=receipt('next','召喚獣 改',142000);
live.ingest({status:'ok',events:[next]},143000);
live.ingest({status:'stale',events:[next]},144000);
assert.equal(live.next(144000),null);
const startup=f.createSummonQueue328();
startup.ingest({status:'ok',events:[delayed],rankings:[next],rows:[{id:next.id,status:'stale',recent:[next]}]},145000);
assert.equal(startup.next(145000),null);
const restored=f.createSummonQueue328(new Map(live.snapshot()));
restored.ingest({status:'ok',events:[next]},145000);
assert.equal(restored.next(145000),null);
const homeQueueStart=out.indexOf('function summonKind328('),homeQueueEnd=out.indexOf('function summonSetup328(',homeQueueStart);
assert.equal(out.slice(homeQueueStart,homeQueueEnd),h.slice(a,z),'web/home gift trigger parity');
console.log('observed receipt fallback, delayed receipt, stale rejection, exact name and dedupe passed');

const fixStart=h.indexOf('function legacyGiftView337('),fixEnd=h.indexOf('function gnRefreshEventBadges319(',fixStart);
const fix=new Function(h.slice(fixStart,fixEnd)+';return {legacyGiftView337,cumulativeLiveIds337}')();
const sample337={eventNews:{kohaku:[{}],audition:[{}],standings:[{key:'202611-kohaku-aka'},{key:'gift-active'}],changes:[{key:'kohaku-event-red'}]},rows:[{eventRanks:[{key:'202611-kohaku-shiro'}]}]};
const clean337=fix.legacyGiftView337(sample337);assert.equal(clean337.eventNews.standings.length,1);assert.equal(clean337.eventNews.changes.length,0);assert.equal(clean337.rows[0].eventRanks.length,0);assert.equal(sample337.eventNews.standings.length,2);
const live337={status:'ok',fetchedAt:new Date(1000000).toISOString(),entries:[{id:'lv123456',userId:'42'},{id:'lv123457',userId:'43',held:true},{id:'lv123458',userId:'44',providerKind:'channel'},{id:'lv123459',userId:'45',publicProfile:{id:'46'}}]};
assert.deepEqual([...fix.cumulativeLiveIds337(live337,1000000)],['42']);assert.equal(fix.cumulativeLiveIds337(live337,1000000,true).size,0);assert.equal(fix.cumulativeLiveIds337(live337,1180001).size,0);assert.deepEqual([...fix.cumulativeLiveIds337({niconicoStale:false,niconicoFetchedAt:1000000,niconico:live337.entries},1000000)],['42']);
const webAssets337=JSON.parse(h.slice(h.indexOf('const WEB_BADGES337=')+'const WEB_BADGES337='.length,h.indexOf(';\nfunction eventBadgeImage325(')));
assert.deepEqual(webAssets337,home335.HOME_BADGES335);
assert.ok(h.includes("art.src='data:image/webp;base64,'"));assert.ok(out.includes('legacyGiftView337(named180)'));assert.ok(out.includes('cumulativeLiveRefresh337(window.homeBadgeFrame335)'));assert.ok(out.includes('LEGACY GIFT FIX 337'));
assert.match(h,/max-height:none!important;overflow:visible!important;display:grid!important/);
console.log('v185 legacy view, event separation CSS, embedded badges and fresh LIVE identity passed');

const rosterSrc338=b.files['details.cjs'];
const server338=new Function(rosterSrc338.slice(rosterSrc338.indexOf('function liveRoster338('),rosterSrc338.indexOf('module.exports.liveRoster338='))+';return liveRoster338')();
const web338=new Function(h.slice(fixStart,fixEnd)+';return cumulativeLiveSelect338')();
const now338=1000000,rows338=Array.from({length:101},(_,i)=>({id:'lv'+(123456+i),userId:String(i+1)}));
rows338.push({id:'lv999999',profileUrl:'https://www.nicovideo.jp/user/999'},{id:'lv999998',userId:'998',publicProfile:{id:'997'}},{id:'lv999997',userId:'996',held:true},{id:'lv999996',userId:'995',programKind:'official'});
const snap338={niconicoStale:false,niconicoFetchedAt:new Date(now338).toISOString(),niconico:rows338};
const roster338=server338(snap338,now338);
assert.equal(roster338.ids.length,102);assert.ok(roster338.ids.includes('101'));assert.ok(roster338.ids.includes('999'));assert.ok(!roster338.ids.includes('998'));assert.equal(server338({...snap338,niconicoStale:true},now338).status,'stale');
const rank338={status:'ok',fetchedAt:new Date(now338).toISOString(),entries:rows338.slice(0,100)};
const feed338={status:'ok',liveRoster338:roster338};
assert.ok(web338(feed338,rank338,now338,true).has('101'));
assert.equal(web338({status:'ok',liveRoster338:{status:'ok',at:now338,ids:[]}},rank338,now338).size,0);
assert.equal(web338(feed338,rank338,now338+180001).size,0);
assert.equal(web338({status:'stale',liveRoster338:roster338},rank338,now338,true).size,0);
assert.equal(web338({},rank338,now338).size,100);
const worker338=fs.readFileSync('worker.js','utf8'),rs=worker338.indexOf('function safeGiftNews180('),re=worker338.indexOf('async function cfGiftNews180(',rs);
const relay338=new Function(worker338.slice(rs,re)+';return safeGiftNews180')();
assert.deepEqual(relay338({status:'ok',checkedAt:now338,rows:[],events:[],liveRoster338:roster338},now338).liveRoster338,roster338);
assert.equal(relay338({status:'ok',checkedAt:now338,rows:[],events:[],liveRoster338:{...roster338,at:now338-180001}},now338).liveRoster338,undefined);
const home338Start=out.indexOf('function cumulativeLiveSelect338('),home338End=out.indexOf('function cumulativeLiveRefresh337(',home338Start);
const web338Start=h.indexOf('function cumulativeLiveSelect338('),web338End=h.indexOf('function cumulativeLiveRefresh337(',web338Start);
assert.equal(out.slice(home338Start,home338End),h.slice(web338Start,web338End));
const mockLink={href:'https://www.nicovideo.jp/user/101',mark:null,querySelector(q){if(q.includes('gn-live337'))return this.mark;if(q.includes('gn-user-icon245'))return {};return null;},append(n){this.mark=n;n.remove=()=>{this.mark=null;}}};
const doc338={getElementById:()=>({querySelectorAll:()=>[mockLink]}),createElement:()=>({})},clock338={now:()=>now338},state338={status:'ok',liveRoster338:roster338};
const paint338=new Function('document','Date','giftNewsState180',h.slice(fixStart,fixEnd)+';return cumulativeLiveRefresh337')(doc338,clock338,state338);
paint338(rank338,true);assert.equal(mockLink.mark.textContent,'LIVE');paint338(rank338,true);assert.equal(mockLink.mark.textContent,'LIVE');state338.liveRoster338={status:'ok',at:now338,ids:[]};paint338(rank338);assert.equal(mockLink.mark,null);
console.log('v186 full live roster, Cloudflare relay, 101st user, independent DOM LIVE and removal passed');

const start339=h.indexOf('function eventBadgeMembers339('),end339=h.indexOf('function gnRefreshEventBadges319(',start339);
const fn339=new Function(h.slice(h.indexOf('function cumulativeLiveIds337('),h.indexOf('function cumulativeLiveRefresh337('))+h.slice(start339,end339)+';return {eventBadgeMembers339,newsRank339}')();
const row339={key:'202612-giftevent-orison8',userId:'42',rank:2,points:100,at:now338,period:'active',metric:'gift'};
const feed339={status:'ok',checkedAt:now338,events:[],rows:[],eventNews:{standings:[row339]},liveRoster338:{status:'ok',at:now338,ids:['42']},adNews:{status:'ok',events:[{id:'lv123456',key:'ad',at:now338,points:100,delta:20,userId:'42'}]}};
const transported339=relay338(feed339,now338);assert.equal(transported339.eventNews.standings.length,1);assert.equal(transported339.adNews.events.length,1);
assert.equal(fn339.eventBadgeMembers339(transported339,null,now338).get('42').live,true);
assert.equal(fn339.eventBadgeMembers339({...feed339,eventNews:{standings:[{...row339,period:'unknown'}]}},null,now338).get('42').live,false);
assert.equal(fn339.eventBadgeMembers339({...feed339,eventNews:{standings:[row339],endedKeys:[row339.key]}},null,now338).size,0);
assert.deepEqual(fn339.newsRank339({userId:'42'},{status:'ok',revenueRankings:[{owner:'user:42',rank:3}]},'gift',new Map([['user:42',['▲ UP 2']]])),{rank:3,move:'▲ UP 2'});
assert.ok(out.includes('function newsPanels339('));assert.ok(h.includes('gn-news-pair339'));
console.log('December event transport, confirmed badge, unknown phase, ad feed and current rank movement passed');

assert.ok(h.includes('row.dataset.gnValue185=JSON.stringify([e,info]);'));assert.ok(out.includes('row.dataset.gnValue185=JSON.stringify([e,info]);'));

const history340=new Function(h.slice(h.indexOf('function adHistoryRows340('),h.indexOf('function newsPanels339('))+';return adHistoryRows340')();
const past340={id:'lv123456',at:now338-700000,points:100,delta:20},new340={...past340,at:now338-1000};
assert.equal(history340({history:[past340,new340],events:[new340]},now338).length,2);
assert.equal(history340({history:[past340,new340],events:[new340]},now338,600000).length,1);
assert.equal(relay338({status:'ok',checkedAt:now338,rows:[],events:[],adNews:{status:'ok',history:[past340,new340],events:[new340]}},now338).adNews.history.length,2);
const {DatabaseSync}=require('node:sqlite'),db340=new DatabaseSync(':memory:');
const sql340=d.slice(d.indexOf('function ensureAdHistory340('),d.indexOf('Object.assign(module.exports,{recordAdHistory340,adHistoryFeed340});'));
const store340=new Function(sql340+';return {recordAdHistory340,adHistoryFeed340}')(),row340={id:'lv123456',name:'A',advertisingSource:'公式一覧'};
store340.recordAdHistory340(db340,row340,'user:42',100000,100);
store340.recordAdHistory340(db340,row340,'user:42',110000,130);
store340.recordAdHistory340(db340,row340,'user:42',110000,130);
assert.equal(store340.adHistoryFeed340(db340,{status:'ok'},120000).events[0].delta,30);
assert.equal(store340.adHistoryFeed340(db340,{status:'ok'},900000).history.length,1);
assert.equal(store340.adHistoryFeed340(db340,{status:'ok'},900000).events.length,0);
store340.recordAdHistory340(db340,{...row340,advertisingSource:'公式番組ページ'},'user:42',120000,200);
assert.equal(store340.adHistoryFeed340(db340,{status:'ok'},130000).history.length,1);
assert.equal(store340.adHistoryFeed340(db340,{status:'ok'},90000000).history.length,0);
db340.close();
assert.ok(h.includes('pair.append(changes340)'));assert.ok(out.includes('news-triple-340'));
console.log('three panels, 24h SQLite advertising history, dedupe, source change, relay and 10m ticker passed');


 // Fresh official event standings must restore badges even with an unavailable news feed.
 const badge341=new Function('homeGiftBadgeState341','cumulativeLiveSelect338',h.slice(h.indexOf('function eventBadgeMembers339('),h.indexOf('function newsRank339('))+';return eventBadgeMembers339');
 const at341=1000000,event341=(key,rank=1)=>({key,status:'ok',period:'active',fetchedAt:at341,rows:[{userId:'42',rank,points:100}]});
 const gift341=event341('202612-giftevent-test'),ad341=event341('202612-nicoadevent-test',4),doc341={status:'ok',events:[gift341,ad341]};
 const idx341=(doc,news={status:'stale'},at=at341)=>badge341(doc,()=>new Set(['42']))(news,null,at);
 assert.deepEqual(idx341(doc341).get('42'),{gift:true,ad:true,other:false,live:true,uncertain:false,crown:true,events:{[gift341.key]:{active:true,rank:1,crown:true},[ad341.key]:{active:true,rank:4,crown:false}}});
 assert.equal(idx341(doc341,{status:'ok',eventNews:{endedKeys:[gift341.key]}}).get('42').gift,false);
 assert.equal(idx341(doc341,undefined,at341+180001).size,0);
 assert.equal(idx341({status:'ok',events:[{...gift341,period:'upcoming'}]}).size,0);
 assert.equal(idx341({status:'ok',events:[{...gift341,final:true}]}).size,0);
 assert.equal(idx341({status:'stale',events:[gift341]}).size,0);
 assert.ok(out.includes('homeGiftBadgeState341'));
 console.log('independent official event badge membership and expiry passed');


 // The public next ranking is older than PR 224; restore badges without importing its unfinished features.
 {
 const next342=fs.readFileSync('rankings/next.html','utf8');
 for(const x of next342.matchAll(/<script(?:\s[^>]*)?>([^]*?)<\/script>/gi))new Function(x[1]);
 const core342=next342.match(/<script id="ranking-next-core">([^]*?)<\/script>/)[1],members342=new Function(core342+';return publicBadgeMembers342')();
 const now342=1000000,frame342={status:'ok',fetchedAt:new Date(now342).toISOString(),entries:[{id:'lv123456',userId:'42'}]},e342={status:'ok',period:'active',key:'202612-giftevent-test',fetchedAt:now342,rows:[{userId:'42',rank:1,points:20}]};
 const idx342=(event,frame=frame342,now=now342)=>members342({status:'ok',events:event},frame,now);
 assert.deepEqual(idx342([e342,{...e342,key:'202612-nicoadevent-test'}]).get('42'),{gift:true,ad:true,other:false,live:true,uncertain:false,crown:true,events:{[e342.key]:{active:true,rank:1,crown:true},'202612-nicoadevent-test':{active:true,rank:1,crown:true}}});
 assert.equal(idx342([e342],{...frame342,stale:true}).get('42').live,false);
 assert.equal(idx342([{...e342,period:'ended'}]).size,0);
 assert.equal(idx342([e342],frame342,now342+180001).size,0);
 assert.ok(!next342.includes("/assets/event-badges-335/"));assert.ok(next342.includes('event-status386'));
 for(const [file,bytes] of Object.entries(webAssets337))assert.equal(fs.readFileSync('assets/event-badges-335/'+file).toString('base64'),bytes,file);
 console.log('public next ranking badge membership and original asset parity passed');
 }


 // Standings can refresh more slowly than the independently verified LIVE status.
 {
 const recent={...row339,at:now338-181000,stale:true};
 const retained=fn339.eventBadgeMembers339({...feed339,eventNews:{standings:[recent]}},null,now338).get('42');
 assert.equal(retained.live,true);assert.notEqual(retained.crown,true);
 assert.equal(fn339.eventBadgeMembers339({...feed339,eventNews:{standings:[{...recent,at:now338-600001}]}},null,now338).size,0);
 const next=fs.readFileSync('rankings/next.html','utf8'),core=next.match(/<script id="ranking-next-core">([^]*?)<\/script>/)[1],fn=new Function(core+';return publicBadgeMembers342')(),frame={status:'ok',fetchedAt:new Date(now338).toISOString(),entries:[{id:'lv123456',userId:'42'}]};
 assert.equal(fn({status:'unavailable'},frame,now338,{status:'ok',eventNews:{standings:[recent]}}).get('42').live,true);
 assert.equal(fn({status:'unavailable'},frame,now338,{status:'ok',eventNews:{standings:[recent],endedKeys:[recent.key]}}).size,0);
 console.log('active event badge retained across standings refresh delay; expired and ended evidence rejected');
 }
