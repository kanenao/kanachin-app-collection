'use strict';
const fs=require('fs'),assert=require('assert/strict');
module.exports=async function(browser){
 const {AWARD_NOMINATIONS389,creatorAwardPage389}=await import('../rankings/award-nominations.mjs');
 const original=fs.readFileSync('rankings/creator.html','utf8'),v23=fs.readFileSync('rankings/v23.html','utf8');
 const roster=JSON.parse(v23.match(/const awardRoster369=Object.freeze\((\[.*?\])\);/)[1]);
 assert.deepEqual(AWARD_NOMINATIONS389.find(y=>y.year===2026).nominees.map(n=>n.name),roster);
 const name=roster[0], years=[...AWARD_NOMINATIONS389,{year:2027,source:'https://blog.nicovideo.jp/niconews/18418',nominees:[{name:'以前の名前',id:'u123',categories:['新人賞'],reason:'公式確認済みの理由（テスト）',detailsSource:'https://live.nicovideo.jp/watch/lv351700250'},{name:'別人',id:'u999'}]}];
 const html=creatorAwardPage389(original,years);
 assert.ok(!creatorAwardPage389(original,[{year:2028,nominees:[{name:'</script><script>alert(1)</script>'}]}]).includes('</script><script>alert(1)</script>'));
 for(const [platform,id,n,expected,width] of [['nico','u123',name,2,1480],['nico','u123',name,2,390],['nico','u123',name,2,320],['nico','u124',name,1,390],['nico','u124','別人',0,320],['nico','c123',name,0,390],['kick','u123',name,0,390],['nico','u123','名前変更済み',1,390]]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.pathname==='/rankings/creator')return r.fulfill({body:html,contentType:'text/html'});if(u.pathname==='/api/creator-records')return r.fulfill({json:{status:'ok',rows:[],profile:{name:n}}});if(u.pathname.startsWith('/api/'))return r.fulfill({json:{status:'ok',rows:[]}});return r.abort();});
  await page.goto('https://fixture.local/rankings/creator?platform='+platform+'&id='+id+'&name='+encodeURIComponent(name));await page.waitForFunction(name=>document.getElementById('name').textContent===name,n);
  assert.equal(await page.locator('#creatorAwardRows389 .award-row389').count(),expected);
  if(expected===2){const content=await page.locator('#creatorAwards389').innerText();assert.match(content,/公式ユーザーID一致/);assert.match(content,/掲載名一致・本人ID未確認/);assert.match(content,/新人賞/);assert.match(content,/公式確認済みの理由（テスト）/);assert.match(content,/公式詳細発表待ち/);assert.ok(content.indexOf('2027')<content.indexOf('2026'));}
  assert.equal(await page.locator('#creatorAwards389').isVisible(),expected>0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);await page.close();
 }
 console.log('Creator award history: 100 official roster entries, annual categories/reasons, ID/name-only distinction, offline profile, Kick/channel exclusion, responsive widths passed');
};
