'use strict';
const fs=require('node:fs'),vm=require('node:vm'),a=require('node:assert/strict');
const src=fs.readFileSync('worker.js','utf8');
const start=src.indexOf('function safeGiftNews180('),end=src.indexOf('async function cfGiftNews180(',start);
a.ok(start>=0&&end>start);
const safe=vm.runInNewContext(src.slice(start,end)+'\nsafeGiftNews180',{validGiftImage184:()=>null});
const now=Date.parse('2026-12-02T12:00:00+09:00'),line=(key,metric,extra={})=>({id:key,key,metric,title:key,period:'active',userId:'123',name:'fixture',rank:2,points:300,at:now,previousRank:3,priorRank:3,priorPoints:200,priorAt:now-1000,deltaPoints:100,...extra});
const ad=line('202611-nicoadevent-osechi','advertising'),banner=line('202611-nicoadevent-christmasbanner','advertising'),gift=line('202611-giftevent-demae31','gift');
const rows=[ad,banner,gift,line(ad.key,'gift'),line(banner.key,'advertising',{period:'ended'}),line('202611-nicoadevent-unknown','advertising'),line('202613-nicoadevent-invalid','advertising'),line('202611-nicoadevent-invalid/','advertising'),line(ad.key,'advertising',{at:now-600001}),line('202611-kohaku-aka','gift')];
const out=safe({status:'ok',checkedAt:now,events:[],rows:[],adRankings:[{owner:'user:123',name:'fixture',rank:1,points:300,programs:2,since:now-1000,checkedAt:now},{owner:'bad',rank:1,points:900,programs:1,since:now,checkedAt:now}],eventNews:{standings:rows,changes:rows,events:[{key:gift.key,period:'active'},{key:banner.key,period:'unknown'}]}},now);a.equal(out.adRankings.length,1);a.equal(out.adRankings[0].points,300);a.equal(out.eventNews.events.length,2);
for(const k of ['standings','changes']){a.deepEqual(Array.from(out.eventNews[k],e=>e.key),[ad.key,banner.key,gift.key,'202611-nicoadevent-unknown']);a.equal(out.eventNews[k].filter(x=>x.metric==='advertising').length,3);a.equal(out.eventNews[k][0].priorRank,3);a.equal(out.eventNews[k][0].priorPoints,200);}
for(const file of ['index.html','rankings/index.html']){
 const html=fs.readFileSync(file,'utf8'),scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([^]*?)<\/script>/gi)].map(m=>m[1]);
 const script=scripts.find(s=>s.includes('function gnEventNews188(root,d)'));
 a.ok(script,file);new vm.Script(script,{filename:file});a.ok(html.includes('gn-event-ad299'),file);a.ok(script.includes('gn-ad-current299'),file);
 const p=script.indexOf('function gnEventNews188(root,d)'),q=script.indexOf('function gnEventNewsBase299(root,d)',p);a.ok(q>p);
 const calls=[],root={children:[],append(...x){this.children.push(...x);}};
 const makeNode=()=>({classList:{add(){},remove(){}},setAttribute(){},querySelector(){return null;}});
 const fake=()=>{const head=makeNode(),list=makeNode();return {children:[head,list],querySelector(s){return s.includes('heading')?head:list;}};};
 const render=(r,d)=>calls.push(d.eventNews.standings.map(e=>e.metric).join(','));
 const context={document:{createElement:fake},gnEventNewsBase299:render,gnEventNewsLegacy274:render,gnAdStatus300:()=>{},Date:{now:()=>now}};
 let helper='';
 if(script.slice(p,q).includes('gnCurrentEventRows326(')){
  const h=script.indexOf('// BEGIN LEGACY EVENT PERIOD GUARD 326'),e=script.indexOf('// END LEGACY EVENT PERIOD GUARD 326',h);
  a.ok(h>=0&&e>h,file+' event guard helper missing');helper=script.slice(h,e)+'\n';
 }
 vm.runInNewContext(helper+script.slice(p,q)+'\ngnEventNews188',context)(root,{eventNews:{standings:[ad,banner,gift]}});
 a.equal(calls.join('|'),'gift|advertising,advertising');a.equal(root.children.length,4);
}
console.log('Nico ad relay allowlist, metric isolation, ended/stale rejection and web board routing passed');

// The public ad relay carries the server-verified source so the bulletin can validate provenance.
a.ok(src.includes("name:txt(e.name,100),userId:uid(e.userId),source:e.source"),'verified ad source must survive the public relay');
const v23=fs.readFileSync('rankings/v23.html','utf8');
a.ok(v23.includes("e.source!=null&&!['公式一覧','公式番組ページ','公式リアルタイム統計','Cloudflare verified'].includes(e.source)"),'bulletin must accept only an absent relay source or a known verified source');
a.ok(v23.includes("mark.textContent=r.kind+' ／ '+state"),'official event banner must not use participant thumbnail fallbacks');

// Validate the real official event-banners JSON contract and ignore untrusted/closed entries.
{
 const cardStart=src.indexOf('function safeOfficialEventCards257('),cardEnd=src.indexOf('async function publicEventCards257(',cardStart);
 a.ok(cardStart>=0&&cardEnd>cardStart);
 const helper=src.slice(0,src.indexOf('async function cfGiftNews180('));
 const cards=vm.runInNewContext(helper.slice(helper.indexOf('function eventImage257('),helper.indexOf('function eventCards257('))+helper.slice(cardStart,cardEnd-1)+'\nsafeOfficialEventCards257',{URL,clean:t=>t,eventImage257:v=>/^https:\/\/nicolive-img\.cdn\.nimg\.jp\//.test(v||'')?v:null});
 const raw={meta:{status:200},data:{eventBanners:[
  {displayName:'公式ギフト開催中',links:{url:'https://blog.nicovideo.jp/niconews/16422'},currentStatus:'ACTIVE',schedule:{activeTime:'2026-12-20T12:00:00+09:00',endTime:'2027-01-03T23:59:59+09:00'},images:[{imageType:'WIDE',url:'https://nicolive-img.cdn.nimg.jp/wide.png'}]},
  {displayName:'終了イベント',links:{url:'https://blog.nicovideo.jp/niconews/14096'},currentStatus:'ENDED',schedule:{endTime:'2026-12-06T23:59:59+09:00'},images:[{imageType:'WIDE',url:'https://nicolive-img.cdn.nimg.jp/ended.png'}]},
  {displayName:'不正URL',links:{url:'https://evil.invalid/x'},currentStatus:'ACTIVE',images:[{imageType:'WIDE',url:'https://nicolive-img.cdn.nimg.jp/evil.png'}]},
 ]}};
 const result=cards(raw,Date.parse('2026-12-22T00:00:00Z'));
 a.equal(result.length,1);a.equal(result[0].period,'active');a.equal(result[0].bannerUrl,'https://nicolive-img.cdn.nimg.jp/wide.png');
}
console.log('Official gift banner source and provenance relay checks passed');

// Keep event thumbnails and dates, but not unrelated URLs or closed events.
{
 const parse=vm.runInNewContext(src.slice(start,end)+'\neventCards257',{URL,clean:t=>t,officialEventUrl120:s=>s.startsWith('https://blog.nicovideo.jp/niconews/')?s:''});
 const active=(n,phase,image)=>'<li class="event-EventList_Item" data-status="'+phase+'"><a class="event-Card" href="https://blog.nicovideo.jp/niconews/'+n+'"><img data-src="'+image+'"><span class="event-Card_Title">公式企画</span></a></li>';
 const img='https://secure-dcdn.cdn.nimg.jp/event/example.webp';
 const cards=parse(active(1,'open',img)+active(2,'ended',img)+active(3,'preparing',img)+active(4,'open','https://evil.invalid/abc.jpg')+active(5,'open',img)+active(5,'ended',img));
 a.equal(cards.length,2);a.equal(cards[0].bannerUrl,img);a.equal(cards[1].bannerUrl,null);
 const data=safe({status:'ok',checkedAt:now,events:[],rows:[],eventNews:{catalog162:[{key:gift.key,title:'イベント',metric:'gift',scoreScope:'event',start:now-1000,end:now+10000,articleUrl163:'https://blog.nicovideo.jp/niconews/123'},{key:ad.key,metric:'advertising',lifecycle164:'active',end:now-1},{key:'bad',metric:'gift'}]}},now);
 a.equal(data.eventNews.catalog162.length,2);a.equal(data.eventNews.catalog162[0].period,'active');a.equal(data.eventNews.catalog162[1].period,'ended');
 console.log('Active thumbnail selection and event catalog relay passed');
}
{
 const meta=vm.runInNewContext(src.slice(start,end)+'\ncampaignPeriod259',{URL,clean:x=>x});
 const article='<meta property="og:image" content="https://secure-dcdn.cdn.nimg.jp/news/live.png">開催期間 2026年12月10日(木) 12:00 ～ 12月24日(木) 23:59';
 const page='https://blog.nicovideo.jp/niconews/123';
 a.equal(meta(article,page).end,Date.parse('2026-12-25T00:00:00+09:00'));
 a.equal(meta(article,page).bannerUrl,'https://secure-dcdn.cdn.nimg.jp/news/live.png');
 a.equal(meta(article+article.replace('24日','23日'),page).end,undefined);
 a.equal(meta(article.replace('開催期間','申込期間'),page).start,undefined);
 console.log('Unambiguous campaign dates, explicit event periods and images passed');
}
