'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),os=require('node:os');
const root=process.argv[2],dir=path.join(root,'.updates','event-list-test'),u=require(path.join(root,'updater.cjs'));
const raw=fs.readFileSync('live-ranking-updates/v0.5.143-events-stable-candidate.json'),bundle=JSON.parse(raw),stable=JSON.parse(fs.readFileSync('live-ranking-updates/v0.5.142.json'));
assert.equal(bundle.version,'0.5.143');assert.equal(Object.keys(bundle.files).length,12);
for(const k of Object.keys(stable.files))if(!['server.cjs','details.cjs','dashboard.html'].includes(k))assert.equal(bundle.files[k],stable.files[k],k+' must be preserved');
fs.mkdirSync(dir,{recursive:true});
for(const [k,v] of Object.entries(u.unpack(raw,u.manifest({schema:1,channel:'stable',version:bundle.version,bundle:'v0.5.143.json',sha256:u.sha(raw)}))))fs.writeFileSync(path.join(dir,k),v);
const doc=(phase,body)=>'<html><head><link rel="canonical" href="https://kick.com/events/browse/'+phase+'"></head><body>'+body+'</body></html>';
const live='<article class="group/live-event"><h3>Fixture</h3><i data-testid="live-status-dot"></i><a href="/events/fixture">Fixture</a><a href="/events/fixture?no-embedded-player=1&amp;c=host" aria-label="host">host</a></article>';
const up='<article class="group/upcoming-event"><h3>Future</h3><a href="/guest">guest</a></article>';
process.env.RANKING_OFFLINE_TEST='1';process.env.RANKING_DATA_DIR=fs.mkdtempSync(path.join(os.tmpdir(),'kick-events-'));
const d=require(path.join(dir,'details.cjs'));
(async()=>{
 let now=1000,fail=false,calls=0;
 const collector=d.createKickEventList143(async url=>{calls++;if(fail)throw Error('blocked');return url.endsWith('/live')?doc('live',live):doc('upcoming',up);},()=>now);
 assert.equal(collector.status().live.status,'unavailable');
 await Promise.all([collector.run(),collector.run()]);assert.equal(calls,2);
 assert.equal(collector.status().live.status,'ok');assert.deepEqual(collector.status().live.rows[0].liveChannels,['host']);
 assert.deepEqual(collector.status().upcoming.rows[0].liveChannels,[]);
 fail=true;now+=120000;await collector.run();assert.equal(collector.status().live.status,'stale');
 now+=3600001;assert.equal(collector.status().live.status,'unavailable');
 assert.equal(d.parseKickEvents143(doc('live','<p>blocked</p>'),'live'),null);
 for(const p of ['index.html','rankings/index.html']){const html=fs.readFileSync(p,'utf8');if(p==='index.html'){assert.doesNotMatch(html,/kick.com\/events\/browse\//);assert.doesNotMatch(html,/id="kick-official-events-guide"/);assert.doesNotMatch(html,/id="gift-news-global180"/);assert.match(html,/class="ranking-entry" href="\/api\/ranking-page"/);}else{assert.match(html,/kick.com\/events\/browse\//);assert.match(html,/id="gift-news-global180"/);}for(const m of html.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi))new Function(m[1]);}
 u.testFiles(dir);
 const child=spawn(process.execPath,[path.join(dir,'server.cjs')],{env:{...process.env,RANKING_PORT:'31993',RANKING_MONITOR_PORT:'31994'},stdio:'inherit'});
 try{
  let health;for(let i=0;i<60;i++){try{health=await(await fetch('http://127.0.0.1:31993/health')).json();break;}catch{await new Promise(r=>setTimeout(r,250));}}
  assert.equal(health?.mode,'hybrid-v0.5.143');
  const event=await(await fetch('http://127.0.0.1:31993/api/kick-events')).json();assert.equal(event.live.status,'unavailable');assert.equal(event.upcoming.status,'unavailable');
  const html=await(await fetch('http://127.0.0.1:31993/dashboard')).text();assert.match(html,/kick-events143-script/);assert.match(html,/kick-gift-rank143/);assert.match(html,/kick-gift-news144/);for(const m of html.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi))new Function(m[1]);
 }finally{child.kill();}
 console.log('Stable inheritance, official event list, stale expiry and offline server passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
