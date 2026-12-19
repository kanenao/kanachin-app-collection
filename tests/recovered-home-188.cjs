'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'),{DatabaseSync}=require('node:sqlite');
const html=fs.readFileSync(process.argv[2]||'home.html','utf8');
const d=require(process.argv[3]||'./live-ranking-server-v0.4.7/.updates/revised188/details.cjs');
const get=(a,b)=>{let i=html.indexOf(a),j=html.indexOf(b,i+1);assert.ok(i>=0&&j>i,a);return html.slice(i,j);};
const now=Date.now(), event={key:'202612-giftevent-test',period:'active',metric:'gift',userId:'42',rank:1,points:100,at:now}, frame={niconicoStale:false,niconicoFetchedAt:now,niconico:[{id:'lv123456',userId:'42'}]}, ad={id:'lv123456',key:'ad1',userId:'42',name:'テスト',at:now-100,delta:50,points:150};
const data={status:'ok',eventNews:{standings:[event]},adNews:{status:'ok',events:[ad],history:[ad],historySaved:true},adRankings:[{owner:'user:42',rank:1,points:150}],revenueRankings:[{owner:'user:42',rank:1,points:100}]};
class N {constructor(tag,cls='',value=''){this.tag=tag;this.className=cls;this.textContent=String(value);this.children=[];this.dataset={};this.style={};}append(...n){this.children.push(...n)}prepend(...n){this.children.unshift(...n)}after(...nodes){let i=this.parent.children.indexOf(this);this.parent.children.splice(i+1,0,...nodes)}querySelector(sel){return this.children.find(x=>x.className.split(' ').includes(sel.slice(1)))||null}}
const gn180=(tag,cls,val)=>new N(tag,cls,val),doc={createElement:tag=>new N(tag)},moves=new Map([['user:42',['▲ UP 2']]]);
const funcs=new Function('document','gn180','gnScroll185','gnTime180','gnNum180','gnGiftMoves304','gnAdMoves303',get('function cumulativeLiveIds337(','function cumulativeLiveRefresh337(')+get('function gnKIcon250(','function gnAudition249(')+get('function eventBadgeMembers339(','function gnPaintAll189(')+';return {eventBadgeMembers339,newsRank339,newsPanels339,adHistoryRows340}')(doc,gn180,n=>n,t=>String(t),n=>String(n),()=>moves,()=>moves);
assert.equal(funcs.eventBadgeMembers339(data,frame,now).get('42').live,true);
assert.equal(funcs.eventBadgeMembers339({...data,eventNews:{standings:[{...event,at:now-240000}]}},frame,now).get('42').crown,undefined);
assert.equal(funcs.eventBadgeMembers339({...data,eventNews:{standings:[event],endedKeys:[event.key]}},frame,now).size,0);
assert.equal(funcs.eventBadgeMembers339({...data,eventNews:{standings:[{...event,period:'unknown'}]}},frame,now).get('42').live,false);
assert.deepEqual(funcs.newsRank339(ad,data,'ad',moves),{rank:1,move:'▲ UP 2'});
assert.equal(funcs.adHistoryRows340(data.adNews,now).length,1);
const root=new N('div'),heading=new N('h4','gn-feed-heading239'),gifts=new N('div','gn-list180'),gift=new N('div');gift.dataset.gnValue185=JSON.stringify([{userId:'42'},'prior']);root.append(heading,gifts);gifts.parent=root;gifts.append(gift);
funcs.newsPanels339(root,data);assert.equal(root.children.length,4);assert.equal(root.children[3].children.length,1);assert.equal(root.children[3].children[0].children.at(-1).children[1].textContent,'▲ UP 2');assert.equal(gift.children[0].children[1].textContent,'▲ UP 2');assert.match(root.children[3].children[0].children[1].href,/user\/42$/);
assert.match(html,/pair\.append\(giftFeed339\);if\(changes340\)pair\.append\(changes340\);pair\.append\(adFeed339\)/);assert.match(html,/@media\(max-width:759px\).*?gn-news-pair339/);assert.ok(html.includes('HOME_BADGES335'));
for(const code of html.matchAll(/<script[^>]*>([^]*?)<\/script>/gi))new Function(code[1]);
const db=new DatabaseSync(':memory:');try{const r={id:'lv123456',name:'test',advertisingSource:'公式一覧'};d.recordAdHistory340(db,r,'user:42',now-3000,100);d.recordAdHistory340(db,r,'user:42',now-2000,150);d.recordAdHistory340(db,r,'user:42',now-2000,150);assert.equal(d.adHistoryFeed340(db,{status:'ok',events:[]},now).history[0].delta,50);const out=d.adHistoryFeed340(db,{status:'ok',events:[ad]},now);assert.equal(out.historySaved,true);assert.equal(out.history.length,2);assert.equal(d.adHistoryFeed340(db,{status:'ok'},now+700000).events.length,0);assert.equal(d.adHistoryFeed340(db,{status:'ok'},now+700000).history.length,1);assert.equal(d.adHistoryFeed340(db,{status:'ok'},now+86400001).history.length,0);}finally{db.close();}
console.log('v188: badge freshness and removal, data-driven gift/ad ranked rows, three-panel anchors, scripts, SQLite history and live-feed fallback passed');
