'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync('rankings/index.html','utf8').replace(/\r\n/g,'\n'),b=JSON.parse(fs.readFileSync('live-ranking-updates/v0.5.147-candidate.json','utf8'));
assert.equal(b.version,'0.5.147');assert.match(b.files['dashboard.html'],/0\.5\.147/);assert.match(b.files['details.cjs'],/kickScopeDashboard316/);assert.equal(Object.keys(b.files).length,12);
for(const [name,s] of Object.entries(b.files)){assert.ok(Buffer.byteLength(s)<=512*1024,name);if(name.endsWith('.cjs'))new Function(s);}
const extract=s=>s.slice(s.indexOf('function kickCardGiftMatch317('),s.indexOf('function kickGiftRankWidget143('));
assert.equal(extract(html),extract(b.files['details.cjs']));
for(const m of html.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi))new Function(m[1]);
const match=new Function(extract(html)+';return kickCardGiftMatch317')();
const row={id:'123',slug:'fixture',rank:2,kicks:500,subscriptions:3,yen:3000,since:123};
const d={status:'ok',rows:[row]};
assert.deepEqual(match('fixture','123',d),{id:'123',rank:2,kicks:500,subs:3,yen:3000,since:123,identity:'id'});
assert.equal(match('renamed','123',d).rank,2);
assert.equal(match('fixture','999',d),null);
assert.equal(match('fixture',null,d).identity,'slug');
assert.equal(match('fixture',null,{...d,rows:[row,{...row,id:'456'}]}),null);
assert.equal(match('fixture','123',{...d,rows:[row,row]}),null);
assert.equal(match('fixture','123',{...d,status:'unavailable'}),null);
assert.equal(match('fixture','123',{...d,status:'saved',rows:[{...row,yen:null,kicks:0,subscriptions:null}]}).yen,null);
assert.equal(match('fixture','123',{...d,rows:[{...row,kicks:0}]}).kicks,0);
for(const s of [html,b.files['details.cjs']]){
 assert.ok(s.includes('cardData=d;cardStale=false;paintCards();'));
 assert.ok(s.includes('cardStale=!!cardData;paintCards();'));
 assert.ok(s.includes("old?.dataset.sig===mark"));
 assert.ok(s.includes("順位未取得"));assert.ok(s.includes("kickGiftCard317"));assert.ok(s.includes("▲ UP "));assert.ok(s.includes("▼ DOWN "));assert.ok(s.includes("→ KEEP"));
}
for(const s of [html,b.files['details.cjs']]){
 assert.ok(s.includes("x.id,x.rank,x.kicks,x.subscriptions,x.yen,x.lastAt"));
 assert.ok(s.includes("throw Error('invalid ranks')"));
 assert.ok(s.includes("move=d.status==='saved'?'更新待ち':cardMoves.get(x.id)"));
}
assert.ok(b.files['server.cjs'].includes("workers.dev/api/live-thumbnail?')?15000:6000"));

const server=b.files['server.cjs'],start=server.indexOf('let index=0,active=0,done=false;'),end=server.indexOf('fail289();}else if(urls.length',start);
assert.ok(start>=0&&end>start);
const race=new Function('sources','Image','img','box','current','setTimeout','clearTimeout',server.slice(start,end+'fail289();'.length));
function fixture(){
 const probes=[],timers=new Set(),img={remove(){this.removed=true;}},box={},current={};
 class Probe{constructor(){probes.push(this);}}
 race(['https://cdn.invalid/one','https://kanachin-app-collection.kanenao0224.workers.dev/api/live-thumbnail?service=kick','/api/thumbnail?platform=kick'],Probe,img,box,current,(fn,ms)=>{const t={fn,ms};timers.add(t);return t;},t=>timers.delete(t));
 return {probes,timers,img,box,current};
}
let f=fixture();assert.equal(f.probes.length,2);const late=f.probes[0].onload;f.probes[1].onload();assert.match(f.img.src,/workers.dev/);late();assert.match(f.img.src,/workers.dev/);assert.equal(f.timers.size,0);f.img.onload();assert.equal(f.current.failed,false);
f=fixture();f.probes[0].onerror();assert.equal(f.probes.length,3);assert.equal(f.timers.size,2);f.probes[2].onload();assert.match(f.img.src,/^\/api\/thumbnail/);
f=fixture();f.probes[0].onerror();f.probes[1].onerror();f.probes[2].onerror();assert.equal(f.current.failed,true);assert.equal(f.box.textContent,'画像取得待ち');assert.equal(f.timers.size,0);
console.log('Kick gift card identity, missing values, saved data, script syntax and home/public parity passed');

const worker=fs.readFileSync('worker.js','utf8');
const eventParser=s=>s.slice(s.indexOf('function parseKickEvents143('),s.indexOf(s.includes('function kickEventState143(')?'function kickEventState143(':'let kickEventsPending308'));
assert.equal(eventParser(worker).replace(/\r\n/g,'\n').trim(),eventParser(b.files['details.cjs']).trim());
const parse=new Function(eventParser(worker)+';return parseKickEvents143')();
const page=body=>'<html><head><link rel="canonical" href="https://kick.com/events/browse/upcoming"></head><body>'+body+'</body></html>';
const item=(name,host,where,description)=>'<article data-testid="upcoming-event-card" '+where+'><h3>'+name+'</h3><p>'+description+'</p><a href="/'+host+'">'+host+'</a></article>';
const rows=parse(page(item('Domestic','jp_host','data-country="JP"','')+item('Overseas','foreign_host','data-country="TH"','Japanese')+item('Unknown','unknown_host','','Japanese')),'upcoming');
assert.deepEqual(rows.map(x=>x.japanLocation),['domestic','foreign','unknown']);
const sanitize=new Function(worker.slice(worker.indexOf('function safeKickEvents143('),worker.indexOf('function parseKickEvents143('))+';return safeKickEvents143')();
const now=1800000000000,clean=sanitize({upcoming:{status:'ok',checkedAt:now,rows}},now);
assert.equal(clean.upcoming.rows[0].id,rows[0].id);
assert.equal(clean.upcoming.rows[0].japanDomestic,true);
assert.equal(clean.upcoming.rows[1].japanDomestic,false);
assert.equal(clean.upcoming.rows[2].japanLocation,'unknown');
assert.ok(html.includes('国内開催を確認できたイベントなし'));
assert.ok(html.includes('開催地未確認'));
assert.ok(html.includes('e?.japanDomestic===true'));
console.log('Official event parser parity, backup identity and domestic classification passed');
