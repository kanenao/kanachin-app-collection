import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync('rankings/nico-gift-encyclopedia.html','utf8');
const v23=readFileSync('rankings/v23.html','utf8');
assert.ok(html.includes('</main>\n<footer id="rankingCopyright915" class="rankingCopyright915">© 2026-2027 <strong>KANACHINLIVE AI RANKING</strong>. All rights reserved.</footer>')); // footer remains visible outside the mode-switched main
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];new Function(script);
const asset=script.match(/function asset\(r\)\{.*?\}\n/)[0];
const core=script.split('// BEGIN SUMMON RANKING VERIFIED')[1].split('// END SUMMON RANKING VERIFIED')[0];
const {verifiedSummon903,rankSummon903,validSummonDetail903,mergeSummonCreators903}=new Function(asset+core+';return {verifiedSummon903,rankSummon903,validSummonDetail903,mergeSummonCreators903}')();
const row=(name,file,count,points)=>({name,thumbnail:'https://ir.cdn.nimg.jp/res/nage/thumbnail/'+file,count,points,creatorCount:1});
const a=row('召喚獣','bahamut.png',2,100000),b=row('召喚獣クローバー','bahamut_green.png',1,50000);
assert.ok(verifiedSummon903(a));assert.ok(verifiedSummon903(b));
for(const r of [{...a,name:'召喚獣風'},{...a,thumbnail:a.thumbnail.replace('ir.cdn.nimg.jp','evil.test')},{...a,thumbnail:a.thumbnail.replace('bahamut.png','user123_bahamut.png')},{...a,thumbnail:b.thumbnail},{...a,count:-1},{...a,points:'100'}])assert.equal(verifiedSummon903(r),false);
assert.deepEqual(rankSummon903([b,a],'points').map(r=>[r.name,r.rank]),[[a.name,1],[b.name,2]]);
assert.deepEqual(rankSummon903([a,{...b,count:2}],'count').map(r=>r.rank),[1,1]);
const d={status:'ok',platform:'nico',name:a.name,creatorPage:1,totalCount:a.count,totalPoints:a.points,creatorCount:1,unknownCreatorPrograms:0,creators:[]};
assert.ok(validSummonDetail903(a,d,1));assert.equal(validSummonDetail903(a,{...d,totalPoints:1},1),false);assert.equal(validSummonDetail903(a,{...d,status:'stale'},1),false);
const recipient=(id,name,count,points)=>({id,name,count,points,lastAt:1});
const groups=[{gift:a,complete:true,rows:[recipient('u1','One',2,100000)]},{gift:b,complete:true,rows:[recipient('u1','One',1,50000)]}];
const combined=mergeSummonCreators903(groups);assert.equal(combined.incomplete,false);assert.equal(combined.rows[0].count,3);assert.equal(combined.rows[0].points,150000);assert.equal(combined.rows[0].kinds,2);assert.deepEqual(combined.rows[0].received.map(r=>[r.name,r.count,r.points]),[[a.name,2,100000],[b.name,1,50000]]);
assert.equal(mergeSummonCreators903([{...groups[0],rows:[...groups[0].rows,...groups[0].rows]}]).rows.length,0);
assert.equal(mergeSummonCreators903([{...groups[0],complete:false}]).incomplete,true);
assert.equal(mergeSummonCreators903([{...groups[0],rows:[recipient('u1','One',1,50000)]}]).incomplete,true);
assert.match(v23,/id="summonRankNav903" href="\/rankings\/nico-gift-encyclopedia\?summon-ranking=1"/);assert.match(v23,/body\[data-platform=kick\] :is\(#giftEncyclopediaNav412,#giftEncyclopediaMain412,#summonRankNav903\)/);
const helpers=script.slice(script.indexOf('const SUMMON_CACHE909='),script.indexOf('function startSummonRanking903(){'));
const {summonAmount909,summonSignature909,usableSummonCache909,summonAvatarUrl910,summonProfileUrl913,summonAutoDelay914}=new Function(asset+core+helpers+';return {summonAmount909,summonSignature909,usableSummonCache909,summonAvatarUrl910,summonProfileUrl913,summonAutoDelay914}')();
assert.equal(summonAvatarUrl910('u12345'),'https://img.nicoprofile.nimg.jp/usericon/1/12345.jpg');assert.equal(summonAvatarUrl910('c42'),'https://secure-dcdn.cdn.nimg.jp/comch/channel-icon/64x64/ch42.jpg');assert.equal(summonAvatarUrl910('u1/evil'),'');
assert.equal(summonAutoDelay914(100000,90000,0),50000);assert.equal(summonAutoDelay914(170000,90000,5000),0);assert.equal(summonAutoDelay914(100000,100000,9000),65000);
assert.equal(summonProfileUrl913('u12345'),'https://www.nicovideo.jp/user/12345');assert.equal(summonProfileUrl913('c42'),'https://ch.nicovideo.jp/ch42');for(const invalid of ['u1/evil','c0','https://evil.test/','u123?x'])assert.equal(summonProfileUrl913(invalid),'');
assert.deepEqual(summonAmount909(100000),{face:100000,income:40000});assert.equal(summonAmount909(-1),null);
const saved={signature:summonSignature909(a),at:1000,creatorCount:1,rows:groups[0].rows};
assert.equal(usableSummonCache909(a,saved,2000),true);
assert.equal(usableSummonCache909(a,saved,1000+15*60*1000+1),false);
assert.equal(usableSummonCache909({...a,count:3},saved,2000),false);
assert.equal(usableSummonCache909(a,{...saved,rows:[...saved.rows,...saved.rows]},2000),false);
if(process.env.RUN_BROWSER==='1'){
 const {chromium}=await import('playwright');const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}: {})});
 try{
  for(const width of [1480,390,320]){
   const page=await browser.newPage({viewport:{width,height:900}});let calls=[];
   const img=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64');
   const more=row('召喚獣ローズ','bahamut_pink.png',21,1050000);more.creatorCount=21;
   await page.route('https://test.invalid/**',r=>{
    const u=new URL(r.request().url());if(u.pathname==='/rankings/nico-gift-encyclopedia')return r.fulfill({contentType:'text/html',body:html});
    calls.push(u.pathname);
    if(u.pathname==='/api/gift-usage')return r.fulfill({json:{status:'ok',platform:'nico',page:1,types:4,rows:[a,b,more,{...b,name:'召喚獣風'}],checkedAt:Date.now(),nextPage:null}});
    if(u.pathname==='/api/gift-usage-detail'){const gift=[a,b,more].find(g=>g.name===u.searchParams.get('name'));const creators=gift===more?Array.from({length:21},(_,i)=>recipient('u'+(i+2),'Person '+(i+2),1,50000)):[recipient('u1','One',gift.count,gift.points)];return r.fulfill({json:{...d,name:gift.name,totalCount:gift.count,totalPoints:gift.points,creatorCount:creators.length,creators,nextCreatorPage:null}});}
    return r.abort();
   });await page.route('https://ir.cdn.nimg.jp/**',r=>r.fulfill({contentType:'image/png',body:img}));await page.route('https://img.nicoprofile.nimg.jp/**',r=>r.fulfill({contentType:'image/png',body:img}));
   await page.goto('https://test.invalid/rankings/nico-gift-encyclopedia?summon-ranking=1');
   await page.locator('#summonCatalogStatus909').filter({hasText:'全保存ページ確認済み'}).waitFor();
   assert.equal(await page.locator('#summonRanking903 .card').count(),3);
   assert.ok(await page.locator('#rankingCopyright915').isVisible());assert.equal(await page.locator('#rankingCopyright915').innerText(),'© 2026-2027 KANACHINLIVE AI RANKING. All rights reserved.');
   const panels=await page.locator('.summonPanel910').evaluateAll(es=>es.map(e=>({x:e.getBoundingClientRect().x,y:e.getBoundingClientRect().y})));if(width>850){assert.equal(panels[0].y,panels[1].y);assert.ok(panels[1].x>panels[0].x);}else assert.ok(panels[1].y<panels[0].y);
   await page.locator('.summonPopular910 .card').first().evaluate(e=>e.dataset.identity='retained');
   assert.equal(await page.locator('#summonPersonSort909').inputValue(),'count');
   assert.equal(await page.locator('#summonTypeSort909').inputValue(),'count');
   await page.getByText('選択済み種類の受取配信者集計',{exact:false}).waitFor();
   assert.equal(await page.locator('.summonPeople903 li').count(),20);
   assert.equal(await page.locator('.summonPopular910 .card').first().getAttribute('data-identity'),'retained');
   assert.equal(await page.locator('.summonPeople903 li').first().locator('.summonAvatar910 img').getAttribute('src'),'https://img.nicoprofile.nimg.jp/usericon/0/1.jpg');
   const row913=page.locator('.summonPeople903 li').first();assert.equal(await row913.locator('.summonOfficialLink913').getAttribute('href'),'https://www.nicovideo.jp/user/1');assert.equal(await row913.locator('.summonOfficialAvatar913').getAttribute('href'),'https://www.nicovideo.jp/user/1');assert.equal(await row913.locator('.summonOfficialLink913').getAttribute('rel'),'noopener noreferrer');assert.equal(await row913.locator('.summonWho909>div>a').first().getAttribute('href'),'/rankings/creator?platform=nico&id=u1');
   assert.equal(await page.locator('.summonPeople903 li').first().locator('.summonChip910 img').count(),2);
   assert.match(await page.locator('.summonPeople903 li').first().locator('.summonReceived910').innerText(),/召喚獣 ×2/);
   await page.locator('.summonPager910 button').last().click();assert.equal(await page.locator('.summonPeople903 li').count(),2);await page.locator('.summonPager910 button').first().click();assert.equal(await page.locator('.summonPeople903 li').count(),20);
   assert.match(await page.locator('.summonPeople903 li').first().innerText(),/150,000pt/);
   assert.match(await page.locator('.summonPeople903 li').first().innerText(),/額面目安 150,000円/);
   assert.match(await page.locator('.summonPeople903 li').first().innerText(),/推定収益（仮40%） 60,000円/);
   await page.locator('#summonTypeSort909').selectOption('points');assert.equal(await page.locator('#summonPersonSort909').inputValue(),'count');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.equal(calls.filter(x=>x.includes('gift-usage-detail')).length,3);
   await page.reload();await page.getByText('選択済み種類の受取配信者集計',{exact:false}).waitFor();
   assert.match(await page.locator('.summonPeople903 li').first().innerText(),/150,000pt/);
   assert.equal(calls.filter(x=>x.includes('gift-usage-detail')).length,3); // persisted cache means no duplicate details on reload
   await page.close();
   const fastPage=await browser.newPage({viewport:{width,height:900}}),fastCalls=[];await fastPage.clock.install();
   const month=new Date(Date.now()+9*3600000).toISOString().slice(0,7),year=month.slice(0,4);
   await fastPage.route('https://test.invalid/**',r=>{const u=new URL(r.request().url());if(u.pathname==='/rankings/nico-gift-encyclopedia')return r.fulfill({contentType:'text/html',body:html});fastCalls.push(u.pathname+u.search);if(u.pathname!=='/api/gift-usage'||u.searchParams.get('summon')!=='1')return r.abort();const period=u.searchParams.get('period'),gift=period===month?b:a;return r.fulfill({json:{status:'ok',summonSchema:1,platform:'nico',period,checkedAt:Date.now(),gifts:[gift],recipients:[{...recipient(period===month?'c42':'u1','One',gift.count,gift.points),kinds:1,received:[gift]}],creatorCount:1,availablePeriods:[year,month],unknownOwnerReceipts:0,truncated:false,partial:true,firstAt:Date.now(),lastAt:Date.now()}});});
   await fastPage.route('https://ir.cdn.nimg.jp/**',r=>r.fulfill({contentType:'image/png',body:img}));await fastPage.route('https://img.nicoprofile.nimg.jp/**',r=>r.fulfill({contentType:'image/png',body:img}));
   await fastPage.goto('https://test.invalid/rankings/nico-gift-encyclopedia?summon-ranking=1');await fastPage.getByText('受取配信者 1人',{exact:false}).waitFor();assert.equal(fastCalls.length,1);
   const dropdown=fastPage.locator('#summonPeriod911');await dropdown.selectOption(year);await fastPage.locator('#summonCatalogStatus909').filter({hasText:year}).waitFor();assert.equal(fastCalls.length,2);
   await dropdown.selectOption(month);await fastPage.locator('.summonPeople903 li').filter({hasText:'50,000pt'}).waitFor();assert.equal(await fastPage.locator('.summonOfficialLink913').getAttribute('href'),'https://ch.nicovideo.jp/ch42');assert.equal(await fastPage.locator('.summonOfficialAvatar913').getAttribute('href'),'https://ch.nicovideo.jp/ch42');assert.equal(fastCalls.length,3);
   await dropdown.selectOption('all');await fastPage.locator('.summonPeople903 li').filter({hasText:'100,000pt'}).waitFor();assert.equal(fastCalls.length,3);
   assert.ok(fastCalls.every(x=>!x.includes('gift-usage-detail')));assert.ok(await fastPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await fastPage.locator('.summonPeople903 li').first().evaluate(e=>e.dataset.retained='yes');await fastPage.clock.fastForward(66000);await fastPage.locator('#summonAuto914').filter({hasText:'約60秒'}).waitFor();assert.equal(fastCalls.length,4);assert.equal(await fastPage.locator('.summonPeople903 li').first().getAttribute('data-retained'),'yes');
   await fastPage.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});await fastPage.clock.fastForward(180000);assert.equal(fastCalls.length,4);assert.match(await fastPage.locator('#summonAuto914').innerText(),/休止中/);await fastPage.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'));});await fastPage.clock.fastForward(1);await fastPage.locator('#summonAuto914').filter({hasText:'約60秒'}).waitFor();assert.equal(fastCalls.length,5);assert.ok(fastCalls.every(x=>!x.includes('gift-usage-detail')));await fastPage.close();
  }
 }finally{await browser.close();}
}
console.log('summon ranking verified source and regression tests passed');
