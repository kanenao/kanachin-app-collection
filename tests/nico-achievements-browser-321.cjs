'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
module.exports=async function(browser){
 const now=Date.now(),id='u85573471',html=fs.readFileSync('rankings/creator.html','utf8');
 const one={id:'1',key:'xmas_award',title:'ニコニコ聖夜のクリスマスプレゼント 受賞',at:Date.parse('2026-12-21T00:00:00+09:00'),category:'rank',rank:10,result:'10位',url:'https://blog.nicovideo.jp/niconews/16877'};
 const score={...one,id:'2',title:'紅白歌枠合戦2026 スコア 90,000 達成',category:'score',rank:null,result:null,threshold:90000};
 const speed={...one,id:'3',title:'公式スピードランキング 受賞',category:'speed',rank:19,threshold:1000000};
 const supporter={...one,id:'4',title:'公式イベント トップサポーター',category:'supporter',rank:3,url:'https://evil.invalid/'};
 const older={...one,id:'5',title:'紅白歌枠合戦2026 年間ランキング 入賞',at:Date.parse('2026-11-30T00:00:00+09:00'),rank:1};
 const actual=process.env.NICO_ACHIEVEMENT_ACTUAL?await import('../rankings/nico-achievements-321.mjs'):null;
 const get=(page)=>actual?actual.parseNicoAchievements321(JSON.parse(fs.readFileSync(page===1?process.env.NICO_ACHIEVEMENT_ACTUAL:process.env.NICO_ACHIEVEMENT_ACTUAL2)),id,page,now):{status:'ok',user:id,page,rawCount:page===1?100:53,officialTotal:153,rows:page===1?[one,score,speed,supporter]:[older],hasNext:page===1};
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[],requests=[];let failed=false;page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{const u=new URL(route.request().url());requests.push(u.pathname+u.search);
   if(u.pathname==='/rankings/creator')return route.fulfill({contentType:'text/html',body:html});
   if(u.pathname==='/api/creator-achievements'){if(failed)return route.fulfill({json:{status:'unavailable'}});return route.fulfill({json:get(Number(u.searchParams.get('page')))});}
   if(u.pathname==='/api/creator-records')return route.fulfill({json:{status:'ok',profile:{name:'確認配信者'},rows:[],nextCursor:null}});
   if(u.pathname==='/api/creator-gifts')return route.fulfill({json:{status:'ok',rows:[],current:[],records:[],recent:[],nextCursor:null}});
   if(u.pathname==='/api/creator-daily')return route.fulfill({json:{status:'ok',rows:[],nextCursor:null}});
   if(u.pathname==='/api/creator-official-history')return route.fulfill({json:{status:'ok',rows:[],hasNext:false}});
   return route.fulfill({json:{status:'unavailable'}});
  });
  try{
   await page.goto('https://fixture.local/rankings/creator?platform=nico&id='+id);assert.equal(requests.filter(x=>x.includes('/api/creator-achievements')).length,0);
   await page.locator('#tab-gift').click();const box=page.locator('#officialAchievement321');await box.getByText(one.title,{exact:true}).waitFor({timeout:10000});
   assert.equal(await page.locator('#achievementSource321').getAttribute('href'),'https://www.nicovideo.jp/user/85573471/achievement');
   assert.match(await box.innerText(),/公式掲載順位：10位/);assert.match(await box.innerText(),/達成スコア：90,000 pt/);assert.match(await box.innerText(),/スピード順位：19位/);assert.match(await box.innerText(),/サポーター順位：3位/);
   assert.equal(await box.locator('a[href*="evil.invalid"]').count(),0);
   await page.locator('#achievementMore321').click();if(actual)await box.getByText('超配信者ギフトイベント2025 入賞',{exact:true}).waitFor();else await box.getByText(older.title,{exact:true}).waitFor();
   assert.equal(await page.locator('#achievementRows321 article').count(),actual?77:5);assert.match(await page.locator('#achievementStatus321').innerText(),/153 \/ 153件/);assert.equal(await page.locator('#achievementMore321').isVisible(),false);
   failed=true;await page.locator('#achievementRefresh321').click();await page.waitForFunction(()=>document.getElementById('achievementStatus321').textContent.includes('再取得待ち'));assert.equal(await page.locator('#achievementRows321 article').count(),actual?77:5);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);console.log('Nico creator achievement tab',width,'PASS',actual?'actual API replay':'fixture');
  }finally{await page.close();}
 }
};
