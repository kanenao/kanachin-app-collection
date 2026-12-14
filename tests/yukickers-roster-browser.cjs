'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {snapshot,reconcile,extractInPage}=require('../scripts/sync-yukickers-roster.cjs');
async function main(){
 const old=snapshot(fs.readFileSync('rankings/next.html','utf8'));
 assert.equal(old.source,'https://yukickers.jp/members');
 assert.ok(old.slugs.length>=5&&old.slugs.length<=50);
 assert.equal(new Set(old.slugs).size,old.slugs.length);
 assert.ok(old.slugs.every(s=>/^[a-z0-9_-]{1,40}$/.test(s)));
 assert.equal(Date.parse(old.expiresAt)-Date.parse(old.checkedAt),7*86400000);
 const now=Date.now(),base={slugs:['aa','bb','cc','dd','ee','ff']},ids=['aa','bb','cc','dd','ee','gg'];
 const update=reconcile(base,ids,now);
 assert.deepEqual(update.slugs,['aa','bb','cc','dd','ee','ff','gg']);
 assert.deepEqual(reconcile(update,ids,now+86400000).slugs,ids);
 assert.throws(()=>reconcile(base,[],now));assert.throws(()=>reconcile(base,['xx','yy','zz','qq','ww'],now));
 if(process.argv.includes('--snapshot-only'))return;
 const {chromium}=require('playwright'),browser=await chromium.launch({headless:true});
 try{const p=await browser.newPage();
 const card=(id,label=id)=>'<article><a href="https://kick.com/'+id+'"><img alt="member"></a><h3>Member</h3><a href="https://x.com/other">X</a><p>@'+label+'</p></article>';
 await p.setContent('<a href="https://kick.com/archive"><img alt="archive"></a><p>個性豊かなユキッカーズのメンバーをご紹介！</p><div>'+card('a')+card('B')+card('c')+card('d')+card('e')+card('wrong','other')+'</div><h2>Event Schedule</h2>'+card('outside'));
 assert.deepEqual(await p.evaluate(extractInPage),['a','b','c','d','e']);
 await p.setContent('<p>メンバー読込中</p>');assert.deepEqual(await p.evaluate(extractInPage),[]);
 }finally{await browser.close();}
 console.log('Yukickers rendered DOM extraction and roster safeguards passed');
}
main().catch(e=>{console.error(e);process.exitCode=1});
