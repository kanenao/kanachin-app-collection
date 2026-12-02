'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});try{
 for(const file of ['/tmp/safe-gift-home184.html','rankings/index.html','index.html']){
 const html=fs.readFileSync(file,'utf8'),script=[...html.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi)].map(m=>m[1]).find(x=>x.includes('function gnBoard180'));
 assert.ok(script,file);const css=[...html.matchAll(/<style[^>]*>([^]*?)<[/]style>/gi)].map(m=>m[1]).filter(x=>x.includes('.gn-scroll185')||x.includes('.gn-ranks180')).join('\n');assert.ok(css,file);
 const page=await browser.newPage({viewport:{width:1280,height:800}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>route.fulfill({status:200,contentType:'application/json',body:'{"status":"unavailable"}'}));
 await page.setContent('<style>'+css+'</style><div style="height:900px"></div><section id="nico-gift-details-168"></section><div style="height:900px"></div>');
 await page.addScriptTag({content:script});
 for(const width of [1280,390]){await page.setViewportSize({width,height:800});await page.evaluate(()=>{
 const now=Date.now(),events=Array.from({length:15},(_,i)=>({key:'event'+i,program:'配信 '+i,id:'lv'+(1000+i),name:'ギフト'+i,point:100,at:now-i*1000,status:'observed'})),rankings=Array.from({length:40},(_,i)=>({id:'lv'+(1000+i),name:'配信 '+i,giftRank:i+1,points:4000-i,rank:i+1})),types={byPoints:Array.from({length:30},(_,i)=>({name:'種類'+i,points:300-i,count:1}))};
 giftNewsState180={status:'ok',observed:40,events,rankings,revenueRankings:rankings.map((r,i)=>({...r,owner:'user:'+(100+i)})),types,coverage:{},rows:[]};gnBoard180();
 const root=document.getElementById('nico-gift-details-168'),feed=root.querySelector('.gn-list180'),rank=root.querySelector('.gn-rank10m185'),type=root.querySelector('.gn-types185');
 window.scrollTo(0,root.offsetTop);feed.scrollTop=120;rank.scrollTop=160;if(type)type.scrollTop=100;
 const anchor=n=>Array.from(n.children).find(c=>c.getBoundingClientRect().bottom>n.getBoundingClientRect().top);
 window.before185={feed,rank,type,y:window.scrollY,rankY:rank.scrollTop,typeY:type?.scrollTop??0,key:anchor(feed).dataset.gnKey185,offset:anchor(feed).getBoundingClientRect().top-feed.getBoundingClientRect().top};
 giftNewsState180={...giftNewsState180,events:[{...events[0],key:'new',program:'新着'},...events].slice(0,15),rankings:rankings.map(r=>({...r,points:r.points+10})),revenueRankings:rankings.map((r,i)=>({...r,owner:'user:'+(100+i),points:r.points+10})),types:{byPoints:types.byPoints.map(r=>({...r,count:2}))}};gnBoard180();
 });const state=await page.evaluate(()=>{const b=window.before185,root=document.getElementById('nico-gift-details-168'),feed=root.querySelector('.gn-list180'),rank=root.querySelector('.gn-rank10m185'),type=root.querySelector('.gn-types185'),a=Array.from(feed.children).find(n=>n.dataset.gnKey185===b.key);return {same:feed===b.feed&&rank===b.rank&&type===b.type,page:Math.abs(window.scrollY-b.y),anchor:Math.abs(a.getBoundingClientRect().top-feed.getBoundingClientRect().top-b.offset),rank:Math.abs(rank.scrollTop-b.rankY),type:Math.abs((type?.scrollTop??0)-b.typeY),overflow:rank.scrollHeight>rank.clientHeight,rankCount:rank.children.length};});
 assert.ok(state.same,file);assert.ok(state.page<=1,file);assert.ok(state.anchor<=1,file);assert.ok(state.rank<=1,file);assert.ok(state.type<=1,file);assert.ok(state.overflow,file);assert.equal(state.rankCount,40,file);
 }
 assert.deepEqual(errors,[],file);await page.close();
 }console.log('Gift board scroll and update regression passed');}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
