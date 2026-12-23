'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
module.exports=async function(browser){
 const worker=fs.readFileSync('worker.js','utf8'),html=fs.readFileSync('rankings/v23.html','utf8'),start=worker.indexOf('function safeOfficialEventCards257('),end=worker.indexOf('async function publicEventCards257(',start);
 const parse=vm.runInNewContext(worker.slice(worker.indexOf('function eventImage257('),worker.indexOf('function eventCards257('))+worker.slice(start,end)+';safeOfficialEventCards257',{URL,clean:(v,n)=>v.slice(0,n)});
 const now=Date.now(),image='https://nicolive-img.cdn.nimg.jp/fixture.png',entry=(id,currentStatus,extras={})=>({id,currentStatus,displayName:'イベント '+id,links:{url:'https://blog.nicovideo.jp/niconews/'+id},schedule:{activeTime:new Date(now+(currentStatus==='ACTIVE'?-60000:60000)).toISOString(),endTime:new Date(now+600000).toISOString()},images:[{imageType:'WIDE',url:image}],...extras});
 const raw=process.env.NICO_EVENT_ACTUAL?JSON.parse(fs.readFileSync(process.env.NICO_EVENT_ACTUAL,'utf8')):{meta:{status:200},data:{eventBanners:[entry(1,'ACTIVE',{canEntry:true}),entry(2,'PREPARING'),entry(3,'OPEN'),entry(4,'WAITING'),entry(5,'ENDED')]}};
 const cards=parse(raw,now),expected=cards.reduce((m,c)=>(m[c.period]=(m[c.period]||0)+1,m),{});
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:950},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{const u=new URL(route.request().url());
   if(u.pathname==='/rankings/next')return route.fulfill({contentType:'text/html',body:html});
   if(u.hostname==='nicolive-img.cdn.nimg.jp')return route.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a8ScAAAAASUVORK5CYII=','base64')});
   if(u.pathname==='/api/nico-event-cards')return route.fulfill({json:{status:'ok',checkedAt:now,cards}});
   if(u.pathname==='/api/home-ranking-data')return route.fulfill({json:{status:'ok',frames:{nico:{status:'ok',home:true,fetchedAt:new Date(now).toISOString(),stale:false,entries:[]}}}});
   return route.fulfill({json:{status:'unavailable'}});
  });
  try{await page.goto('https://fixture.example/rankings/next');const dots=page.locator('#officialBannerPanel .official-banner-dot');await page.locator('#officialBannerRows img').waitFor({timeout:10000});
   assert.equal(await dots.count(),cards.length);
   assert.match(await page.locator('#officialBannerStatus').innerText(),new RegExp('開催中 '+(expected.active||0)+'／事前受付 '+(expected.entry||0)+'／開催予定 '+(expected.upcoming||0)));
   for(let i=0;i<cards.length;i++){
    await dots.nth(i).click();
    const actual=await page.locator('#officialBannerRows a').getAttribute('href'),card=cards.find(c=>c.url===actual);
    assert.ok(card);assert.equal(await page.locator('#officialBannerRows img').getAttribute('src'),card.bannerUrl);
    assert.match(await page.locator('#officialBannerRows .official-banner-label').innerText(),new RegExp(card.period==='entry'?'事前エントリー受付中':card.period==='active'?'開催中':'開催予定'));
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
   console.log('Nico official banner carousel',width,'PASS',cards.length,expected);
  }finally{await page.close();}
 }
};
