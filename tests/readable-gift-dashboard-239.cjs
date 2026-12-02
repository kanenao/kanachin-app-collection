'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true});try{
 for(const file of ['rankings/index.html','index.html','/tmp/safe-gift-home184.html']){
  const html=fs.readFileSync(file,'utf8'),script=[...html.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi)].map(m=>m[1]).find(x=>x.includes('function gnBoard180'));assert.ok(script,file);
  const css=[...html.matchAll(/<style[^>]*>([^]*?)<[/]style>/gi)].map(m=>m[1]).join('\n'),page=await browser.newPage({viewport:{width:1280,height:800}});
  await page.route('**/*',r=>r.fulfill({status:200,contentType:'application/json',body:'{"status":"unavailable"}'}));
  await page.setContent('<style>'+css+'</style><div class="rankings"><section id="nico-gift-details-168"></section></div>');
  await page.addScriptTag({content:script});await page.evaluate(()=>{
   const now=Date.now(),events=Array.from({length:15},(_,i)=>({key:'g'+i,program:'配信者 '+i,id:'lv'+(123450+i),name:'ギフト名'+i,point:100,at:now-i*1000,status:'observed'})),rankings=Array.from({length:30},(_,i)=>({id:'lv'+(123450+i),name:'配信者 '+i,giftRank:i+1,points:4000-i,rank:i+1})),types={byPoints:Array.from({length:30},(_,i)=>({name:'ギフト種類 '+i,points:300-i,count:1}))};
   const kohaku=['紅組','白組'].map((team,j)=>({team,status:'observed',checkedAt:now,rows:Array.from({length:20},(_,i)=>({rank:i+1+j*15,userId:String(1000+i+j*20),name:team+'の配信者 '+i,points:725890-i*100}))}));
   giftNewsState180={status:'ok',observed:30,events,rankings,revenueRankings:rankings.map((r,i)=>({...r,owner:'user:'+(100+i)})),types,coverage:{},rows:[],eventNews:{kohaku,changes:[],standings:[]}};gnBoard180();
  });
  const compact=html.includes('gn-compact-style272'),paired=html.includes('ad-cumulative-pair302')||html.includes('ad-event-grid301');if(compact)await page.locator('.gn-kohaku272 summary').click();
  for(const width of [1280,768,390]){
   await page.setViewportSize({width,height:800});
   const result=await page.evaluate(()=>{const root=document.querySelector('#nico-gift-details-168'),q=s=>root.querySelector(s),r=n=>n.getBoundingClientRect(),a=q('.gn-list180'),b=q('.gn-rank10m185'),c=q('.gn-types185'),red=q('.gn-kohaku-list227.gn-red181'),white=q('.gn-kohaku-list227.gn-white181');const ad=q('.gn-ad-rank300');return {adSide:ad&&r(ad).left>r(b).left+10&&Math.abs(r(ad).top-r(b).top)<50,adBelow:ad&&r(ad).top>=r(b).bottom-1,adFit:ad&&r(ad).right<=r(root).right+2&&ad.scrollWidth<=ad.clientWidth+2,feedAbove:r(b).top>=r(a).bottom-1,topSide:r(b).left>r(a).left+10&&r(c).left>r(b).left+10,compactSide:r(b).top>=r(a).bottom-1&&r(c).left>r(b).left+10,teamSide:r(red).left>r(white).left+10&&Math.abs(r(red).top-r(white).top)<2,fit:[a,b,c,red,white].every(x=>r(x).width>0&&r(x).right<=r(root).right+2&&x.scrollWidth<=x.clientWidth+2),scroll:a.scrollHeight>a.clientHeight&&red.scrollHeight>red.clientHeight,rank:white.firstElementChild.textContent,heading:q('.gn-feed-heading239').textContent,font:parseFloat(getComputedStyle(red.firstElementChild).fontSize)};});
   assert.ok(result.fit&&result.scroll&&result.font>=13,file+' '+width+' '+JSON.stringify(result));assert.match(result.rank,/16位/);assert.match(result.heading,/リアルタイム/);if(paired){assert.ok(result.adFit&&result.feedAbove,file+' cumulative fit '+JSON.stringify(result));if(width===1280){assert.ok(result.adSide,file+' cumulative pair '+JSON.stringify(result));if(!compact)assert.ok(result.teamSide,file+' teams');}if(width===390)assert.ok(result.adBelow&&!result.teamSide,file+' mobile cumulative '+JSON.stringify(result));}else if(compact){if(width>520)assert.ok(result.compactSide,file+' '+JSON.stringify(result));else assert.ok(!result.teamSide,file+' narrow teams');}else if(width===1280)assert.ok(result.topSide&&result.teamSide,file+' '+JSON.stringify(result));else assert.ok(!result.teamSide,file+' narrow teams');
  }
  await page.evaluate(()=>{const root=document.querySelector('#nico-gift-details-168'),list=root.querySelector('.gn-rank10m185');list.scrollTop=100;window.before239={list,pos:list.scrollTop};giftNewsState180={...giftNewsState180,rankings:giftNewsState180.rankings.map(x=>({...x,points:x.points+1})),revenueRankings:giftNewsState180.revenueRankings.map(x=>({...x,points:x.points+1}))};gnBoard180();});
  assert.ok(await page.evaluate(()=>{const list=document.querySelector('.gn-rank10m185');return list===window.before239.list&&Math.abs(list.scrollTop-window.before239.pos)<=1;}),file+' scroll preservation');await page.close();
 }
 console.log('Readable gift dashboard: desktop/mobile, actual standings, scroll stability, readable text and no overflow passed');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
