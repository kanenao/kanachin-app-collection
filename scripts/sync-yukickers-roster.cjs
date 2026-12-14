'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const SOURCE='https://yukickers.jp/members',PATH='rankings/next.html',DAY=86400000;
const marker=/\/\* YUKICKERS_ROSTER_START \*\/([^\n]+?)\/\* YUKICKERS_ROSTER_END \*\//g;
function snapshot(html){const matches=[...html.matchAll(marker)];assert.equal(matches.length,1,'unique roster marker');return JSON.parse(matches[0][1]);}
function reconcile(old,slugs,now=Date.now()){
 assert.ok(Array.isArray(slugs)&&slugs.length>=5&&slugs.length<=50,'unexpected roster size');
 assert.ok(slugs.every(s=>/^[a-z0-9_-]{1,40}$/.test(s)));
 const ids=[...new Set(slugs)].sort();assert.equal(ids.length,slugs.length);
 assert.ok(old.slugs.filter(s=>ids.includes(s)).length>=Math.ceil(old.slugs.length*.6),'unexpected roster loss; retain previous');
 const removed=old.slugs.filter(s=>!ids.includes(s)),candidate=old.pendingRemoval||[];
 const confirmed=removed.length&&JSON.stringify(removed)===JSON.stringify(candidate)&&now-Date.parse(old.pendingSince)>=DAY;
 const pending=removed.length&&!confirmed;
 return {source:SOURCE,checkedAt:new Date(now).toISOString(),expiresAt:new Date(now+7*DAY).toISOString(),slugs:pending?[...new Set([...ids,...removed])].sort():ids,...(pending?{pendingRemoval:removed,pendingSince:JSON.stringify(removed)===JSON.stringify(candidate)?old.pendingSince:new Date(now).toISOString()}: {})};
}
// Run only on the official rendered members page. Require an image-bearing Kick link
// and a matching displayed @slug in the same compact member card, never X or archive links.
function extractInPage(){
 const phrase=[...document.querySelectorAll('body *')].find(e=>e.children.length===0&&e.textContent.includes('個性豊かなユキッカーズのメンバーをご紹介'));
 if(!phrase)return [];
 const start=phrase, end=[...document.querySelectorAll('h1,h2,h3,h4,section,div')].find(e=>e.children.length===0&&e.textContent.trim()==='Event Schedule'&&(start.compareDocumentPosition(e)&Node.DOCUMENT_POSITION_FOLLOWING));
 if(!end)return [];
 const found=new Set();
 for(const a of document.querySelectorAll('a[href]')){
  if(!(start.compareDocumentPosition(a)&Node.DOCUMENT_POSITION_FOLLOWING)||!(a.compareDocumentPosition(end)&Node.DOCUMENT_POSITION_FOLLOWING)||!a.querySelector('img[alt]'))continue;
  let u;try{u=new URL(a.href)}catch{continue}
  if(u.origin!=='https://kick.com'||u.search||u.hash||!/^\/[a-z0-9_-]{1,40}\/?$/i.test(u.pathname))continue;
  const slug=u.pathname.split('/')[1].toLowerCase();
  for(let card=a.parentElement,level=0;card&&level<6;card=card.parentElement,level++){
   if(card.contains(start)||card.contains(end)||card.querySelectorAll('a[href^="https://kick.com/"]').length!==1)break;
   const tokens=[...card.innerText.matchAll(/(?:^|\s)@([a-z0-9_-]{1,40})(?=$|\s)/gi)].map(m=>m[1].toLowerCase());
   if(tokens.includes(slug)){found.add(slug);break;}
  }
 }
 return [...found].sort();
}
async function fetchRoster(){
 const {chromium}=require('playwright');const browser=await chromium.launch({headless:true});
 try{const page=await browser.newPage();await page.goto(SOURCE,{waitUntil:'domcontentloaded',timeout:45000});assert.equal(new URL(page.url()).origin,'https://yukickers.jp');
 await page.waitForFunction(extractInPageString=>{return document.body.innerText.includes('個性豊かなユキッカーズのメンバーをご紹介')&&document.body.innerText.includes('@')},null,{timeout:30000});
 let prior='',stable=0;for(let i=0;i<10;i++){const ids=await page.evaluate(extractInPage),sig=ids.join(',');if(ids.length>=5&&sig===prior)stable++;else stable=0;if(stable>=2)return ids;prior=sig;await page.waitForTimeout(1500);}throw Error('official rendered roster did not stabilize');
 }finally{await browser.close();}
}
async function main(){
 const html=fs.readFileSync(PATH,'utf8'),old=snapshot(html),ids=await fetchRoster(),next=reconcile(old,ids);
 const updated=html.replace(marker,()=> '/* YUKICKERS_ROSTER_START */'+JSON.stringify(next)+'/* YUKICKERS_ROSTER_END */');
 fs.writeFileSync(PATH,updated);console.log('Official roster confirmed: '+ids.length+' / published '+next.slugs.length);
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={snapshot,reconcile,extractInPage};
