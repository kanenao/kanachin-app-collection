import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';
const html=fs.readFileSync('rankings/v23.html','utf8');
const browser=await chromium.launch({headless:true});
try{
 for(const width of [1480,390,320])for(const platform of ['niconico','kick']){
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
  await page.route('**/*',route=>{const u=new URL(route.request().url());if(u.pathname==='/rankings/next/'+platform&&route.request().resourceType()==='document')return route.fulfill({contentType:'text/html; charset=utf-8',body:html});return route.fulfill({status:503,contentType:'application/json',body:'{}'});});
  await page.addInitScript(()=>{window.__testNow=Date.parse('2026-12-30T15:00:00Z');const Native=Date;window.Date=class extends Native{constructor(...args){super(...(args.length?args:[window.__testNow]))}static now(){return window.__testNow}};});
  await page.goto('https://ranking.invalid/rankings/next/'+platform);
  const transition=async iso=>{await page.evaluate(iso=>{window.__testNow=Date.parse(iso);window.dispatchEvent(new Event('pageshow'))},iso);};
  const state=()=>page.evaluate(()=>({selected:document.body.dataset.platform,accent:getComputedStyle(document.body).getPropertyValue('--accent').trim(),banner:document.querySelector('#season292Banner').hidden,title:document.querySelector('#season292Title').textContent,tag:getComputedStyle(document.querySelector('.newyear558-tag')).display,special:document.body.dataset.newyear558,scroll:document.documentElement.scrollWidth,music:document.querySelector('#christmasMusic331').hidden,snow:document.querySelector('#christmasSnow309').hidden,pattern:getComputedStyle(document.body).backgroundImage}));
  const before=await state();assert.equal(before.selected,platform==='kick'?'kick':'nico');assert.equal(before.special,undefined);assert.equal(before.tag,'none');
  await transition('2026-12-31T15:00:00Z');const active=await state();
  assert.equal(active.title,'謹賀新年 2027');assert.equal(active.special,'true');assert.equal(active.tag,'block');assert.equal(active.banner,false);assert.equal(active.accent,before.accent);assert.equal(active.music,true);assert.equal(active.snow,true);assert.notEqual(active.pattern,'none');assert.ok(active.scroll<=Math.max(width,before.scroll)+1,'no added horizontal overflow');
  assert.ok(await page.locator('#season292Banner').isVisible());
  if(await page.locator('#navExpand380').isVisible()&&await page.locator('#navExpand380').getAttribute('aria-expanded')==='false')await page.locator('#navExpand380').click();
  for(const metric of ['aiArticle','aiNews','aiPaper','viewers','programGuide']){
   const b=page.locator('button[data-metric="'+metric+'"]');if(await b.isVisible()){await b.click({timeout:3000});assert.equal(await b.getAttribute('aria-pressed'),'true');assert.equal((await state()).special,'true');}
  }
  await transition('2027-01-03T14:59:59Z');assert.equal((await state()).special,'true');
  await transition('2027-01-03T15:00:00Z');const after=await state();assert.equal(after.special,undefined);assert.equal(after.banner,true);assert.equal(after.tag,'none');assert.equal(after.accent,before.accent);assert.equal(after.music,true);assert.equal(after.snow,true);
  console.log(platform,width,'date boundaries, actual ranking route, nav and contrast accents PASS');await page.close();
 }
}finally{await browser.close()}
