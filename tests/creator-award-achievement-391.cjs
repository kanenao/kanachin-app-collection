'use strict';
const fs=require('fs'),assert=require('assert/strict');
module.exports=async browser=>{
 const {creatorAwardPage389}=await import('../rankings/award-nominations.mjs');
 const {parseNicoAchievements321}=await import('../rankings/nico-achievements-321.mjs');
 const html=creatorAwardPage389(fs.readFileSync('rankings/creator.html','utf8')),now=Date.now(),id='u36867326';
 const raw=(page)=>({meta:{status:200},data:{total_count:101,user_achieved_histories:page===1?[{user_id:36867326,id:1,achieved_at:'2025-12-28T00:00:00+09:00',achievement:{key:'nicolive_liveawards_niconama_of_the_year_202512',name:'ニコニコ生放送アワード2025 ニコ生・オブ・ザ・イヤー  受賞',group_keys:['nicolive_group','event_group'],related_url:'https://live.nicovideo.jp/watch/lv348944464'}},{user_id:36867326,id:2,achieved_at:'2025-12-28T00:00:00+09:00',achievement:{key:'ordinary_event_award',name:'一般イベント 受賞',group_keys:['event_group']}}]:[{user_id:36867326,id:3,achieved_at:'2024-12-21T16:00:00+09:00',achievement:{key:'nicolive_liveawards_streamer_of_the_year_202412',name:'ニコニコ生放送アワード2024 Streamer of the Year 受賞',group_keys:['nicolive_group','event_group','nicoft_commemorative_badge'],related_url:'https://live.nicovideo.jp/watch/lv346141808'}}]}});
 const get=page=>parseNicoAchievements321(raw(page),id,page,now);
 for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}}),requests=[],errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.pathname==='/rankings/creator')return r.fulfill({body:html,contentType:'text/html'});if(u.pathname==='/api/creator-achievements'){const n=Number(u.searchParams.get('page'));requests.push(n);return r.fulfill({json:get(n)});}if(u.pathname==='/api/creator-records')return r.fulfill({json:{status:'ok',rows:[],profile:{name:'確認対象配信者'}}});if(u.pathname.startsWith('/api/'))return r.fulfill({json:{status:'unavailable'}});return r.abort();});
  try{await page.goto('https://fixture.local/rankings/creator?platform=nico&id='+id);await page.waitForFunction(()=>document.querySelectorAll('#creatorAwardRows389 [data-official-award391]').length===2);const awards=await page.locator('#creatorAwardRows389').innerText();assert.match(awards,/2025.*受賞/);assert.match(awards,/2024.*受賞/);assert.match(awards,/ニコ生・オブ・ザ・イヤー/);assert.match(awards,/Streamer of the Year/);assert.match(awards,/2025\/12\/28/);assert.match(awards,/本人ID確認済み/);assert.doesNotMatch(awards,/一般イベント/);assert.deepEqual(requests,[1,2]);assert.ok(awards.indexOf('2025')<awards.indexOf('2024'));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);}finally{await page.close();}
 }
 console.log('Creator award official achievements: automatic paginated historical lookup, exact ID, verified award category and date, non-awards excluded, responsive passed');
};
