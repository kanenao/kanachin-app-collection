import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync('rankings/nico-gift-encyclopedia.html','utf8');
const v23=readFileSync('rankings/v23.html','utf8');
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
const combined=mergeSummonCreators903(groups);assert.equal(combined.incomplete,false);assert.equal(combined.rows[0].count,3);assert.equal(combined.rows[0].points,150000);assert.equal(combined.rows[0].kinds,2);
assert.equal(mergeSummonCreators903([{...groups[0],rows:[...groups[0].rows,...groups[0].rows]}]).rows.length,0);
assert.equal(mergeSummonCreators903([{...groups[0],complete:false}]).incomplete,true);
assert.equal(mergeSummonCreators903([{...groups[0],rows:[recipient('u1','One',1,50000)]}]).incomplete,true);
assert.match(v23,/id="summonRankNav903" href="\/rankings\/nico-gift-encyclopedia\?summon-ranking=1"/);assert.match(v23,/body\[data-platform=kick\] :is\(#giftEncyclopediaNav412,#giftEncyclopediaMain412,#summonRankNav903\)/);
const helpers=script.slice(script.indexOf('const SUMMON_CACHE909='),script.indexOf('function startSummonRanking903(){'));
const {summonAmount909,summonSignature909,usableSummonCache909}=new Function(asset+core+helpers+';return {summonAmount909,summonSignature909,usableSummonCache909}')();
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
   await page.route('https://test.invalid/**',r=>{
    const u=new URL(r.request().url());if(u.pathname==='/rankings/nico-gift-encyclopedia')return r.fulfill({contentType:'text/html',body:html});
    calls.push(u.pathname);
    if(u.pathname==='/api/gift-usage')return r.fulfill({json:{status:'ok',platform:'nico',page:1,types:3,rows:[a,b,{...b,name:'召喚獣風'}],checkedAt:Date.now(),nextPage:null}});
    if(u.pathname==='/api/gift-usage-detail'){const gift=u.searchParams.get('name')===a.name?a:b;return r.fulfill({json:{...d,name:gift.name,totalCount:gift.count,totalPoints:gift.points,creators:[recipient('u1','One',gift.count,gift.points)],nextCreatorPage:null}});}
    return r.abort();
   });await page.route('https://ir.cdn.nimg.jp/**',r=>r.abort());
   await page.goto('https://test.invalid/rankings/nico-gift-encyclopedia?summon-ranking=1');
   await page.locator('#summonCatalogStatus909').filter({hasText:'全保存ページ確認済み'}).waitFor();
   assert.equal(await page.locator('#summonRanking903 .card').count(),2);
   assert.equal(await page.locator('#summonPersonSort909').inputValue(),'count');
   assert.equal(await page.locator('#summonTypeSort909').inputValue(),'count');
   await page.getByText('選択済み種類の受取配信者集計',{exact:false}).waitFor();
   assert.equal(await page.locator('.summonPeople903 li').count(),1);
   assert.match(await page.locator('.summonPeople903 li').innerText(),/150,000pt/);
   assert.match(await page.locator('.summonPeople903 li').innerText(),/額面目安 150,000円/);
   assert.match(await page.locator('.summonPeople903 li').innerText(),/推定収益（仮40%） 60,000円/);
   await page.locator('#summonTypeSort909').selectOption('points');assert.equal(await page.locator('#summonPersonSort909').inputValue(),'count');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.equal(calls.filter(x=>x.includes('gift-usage-detail')).length,2);
   await page.reload();await page.getByText('選択済み種類の受取配信者集計',{exact:false}).waitFor();
   assert.match(await page.locator('.summonPeople903 li').innerText(),/150,000pt/);
   assert.equal(calls.filter(x=>x.includes('gift-usage-detail')).length,2); // persisted cache means no duplicate details on reload
   await page.close();
  }
 }finally{await browser.close();}
}
console.log('summon ranking verified source and regression tests passed');
