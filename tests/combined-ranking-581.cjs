const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const pageSource=fs.readFileSync('rankings/combined-581.html','utf8');
const v23=fs.readFileSync('rankings/v23.html','utf8'),worker=fs.readFileSync('worker.js','utf8');
assert(v23.includes('href="/rankings/next/combined" class="combined-tab581"'));
assert(worker.includes('url.pathname==="/rankings/next/combined"')&&worker.includes('combinedRanking581'));
const script=pageSource.match(/<script>([\s\S]*?)<\/script>/)[1],model=script.slice(0,script.indexOf('const nameOf='));
const {compareMix,mixHistory591,rankServices939}=new Function(model+'return {compareMix,mixHistory591,rankServices939}')();
const now=Date.now();
function frame(p,nums,act,at=now){return {status:'ok',home:true,fetchedAt:new Date(at).toISOString(),entries:nums.map((v,i)=>({id:p==='nico'?'lv'+(100000+i):'kick'+i,name:p+'配信者'+i,title:'テスト番組',thumbnail:p==='nico'?'https://listing-thumbnail.live.nicovideo.jp/test.jpg':'https://web.kick.com/test.jpg',publicProfile:{avatar:p==='nico'?'https://img.nicoprofile.nimg.jp/test.jpg':'https://files.kick.com/test.jpg'},startedAt:now-1200000,nicoConcurrentEstimate:{value:v,at,model:'arrival-cohort-survival-v3',confidence:'medium',initial:false},viewers:v,viewerObservationVerified287:true,viewerObservedAt287:at,viewerBroadcasterId288:1000+i,activitySampleEnd:at/1000,active10m:act[i],activeWindowSeconds:600,activeSampledAt:at,activeUsers:act[i],activePartial:false}))};}
const frames={nico:frame('nico',[10,20,30,40,50],[1,2,3,4,5]),kick:frame('kick',[1000,2000,3000,4000,5000],[2,4,6,8,10])};
let out=compareMix(frames,'all',now);assert.equal(out.ranked.length,10);assert.deepEqual(out.ranked.map(x=>x.rank),[1,1,3,3,5,5,7,7,9,9]);assert.equal(out.ranked[0].score,100);assert.equal(out.ranked.at(-1).score,0);
let altered=structuredClone(frames);altered.kick.entries[4].activePartial=true;assert.equal(compareMix(altered,'all',now).ranked.length,0);assert.equal(compareMix(altered,'aud',now).ranked.length,10);
altered=structuredClone(frames);altered.kick.entries[0].viewers=null;assert.equal(compareMix(altered,'aud',now).ranked.length,0);assert.equal(compareMix(altered,'act',now).ranked.length,10);
altered=structuredClone(frames);altered.kick.entries[0].viewerObservationVerified287=false;assert.equal(compareMix(altered,'all',now).ranked.length,0);
altered=structuredClone(frames);altered.nico.stale=true;assert.equal(compareMix(altered,'all',now).ranked.length,0);
altered=structuredClone(frames);altered.kick.fetchedAt=new Date(now-100000).toISOString();assert.equal(compareMix(altered,'all',now).ranked.length,0);
altered=structuredClone(frames);altered.kick.entries[0].startedAt=now-10000;assert.equal(compareMix(altered,'act',now).ranked.length,0);
altered=structuredClone(frames);for(const p of ['nico','kick'])for(const r of altered[p].entries){r.viewers=1;r.nicoConcurrentEstimate.value=1;r.active10m=r.activeUsers=0;}assert(compareMix(altered,'all',now).ranked.every(r=>r.score===50&&r.rank===1));
// Low-confidence Nico estimates remain reference entries ONLY on initial viewing scale.
altered=structuredClone(frames);altered.nico.entries[0].nicoConcurrentEstimate.initial=true;
assert.equal(compareMix(altered,'aud',now).ranked.length,10);assert.equal(compareMix(altered,'all',now).ranked.length,0);
assert.equal(compareMix(altered,'aud',now).stats.nico.lowAud,1);assert.equal(compareMix(altered,'aud',now).ranked.find(x=>x.r.id===altered.nico.entries[0].id).audQuality,'initial');
const hist=mixHistory591(),series=(at,change=0)=>({nico:frame('nico',[10,20,30,40,50].map((v,i)=>Math.round(v*(1+change*(i+1)/10))),[1,2,3,4,5],at),kick:frame('kick',[1000,2000,3000,4000,5000].map((v,i)=>Math.round(v*(1+change*(i+1)/10))),[2,4,6,8,10],at)});
for(let i=0;i<=10;i++){const at=now-600000+i*60000,f=series(at,i/10);hist.ingest(f,at);hist.ingest(f,at);}
const latest=series(now,1);out=compareMix(latest,'growth5',now,hist);assert.equal(out.ranked.length,10);assert.equal(out.ranked[0].g5.points,6);assert.equal(out.ranked[0].g5.seconds,300);assert.ok(out.ranked[0].growth5>0);assert.equal(out.ranked[0].cohort,5);
out=compareMix(latest,'growth10',now,hist);assert.equal(out.ranked.length,10);assert.equal(out.ranked[0].g10.seconds,600);assert.equal(out.ranked[0].g10.points,11);
out=compareMix(latest,'all3',now,hist);assert.equal(out.ranked.length,10);assert.deepEqual(out.weights,[40,35,25]);assert.equal(out.ranked[0].score,100);assert.equal(out.ranked[0].rank,1);
let fail=structuredClone(latest);fail.kick.entries[0].viewerObservedAt287=now-1000;hist.ingest(fail,now);assert.equal(compareMix(fail,'growth5',now,hist).ranked.length,0,'retrograde observation resets the affected slot');
hist.clear();hist.ingest(latest,now);assert.equal(compareMix(latest,'growth5',now,hist).ranked.length,0,'new visit/reconnect cannot invent history');
const seeded=mixHistory591();seeded.ingest(latest,now);
const archive={status:'ok',observedAt:now,tracks:latest.kick.entries.map((r,i)=>({id:r.id,start:r.startedAt,broadcaster:r.viewerBroadcasterId288,points:Array.from({length:11},(_,j)=>[now-600000+j*60000,j===10?r.viewers:r.viewers-100+10*j])}))};
seeded.seedKick(latest.kick,archive,now);out=compareMix(latest,'aud',now,seeded);
assert.equal(out.stats.kick.growth5,5);assert.equal(out.stats.kick.growth10,5);assert.equal(out.stats.nico.growth5,0);assert(out.ranked.filter(x=>x.p==='kick').every(x=>x.g5.saved&&x.g10.saved));
assert.equal(compareMix(latest,'growth5',now,seeded).ranked.length,0,'do not mix an uncovered Nico group');
for(const alter of [x=>x.tracks[0].start++,x=>x.tracks[0].broadcaster++,x=>x.tracks[0].points.pop()&&x.tracks[0].points.push([now,999]),x=>x.tracks[0].points.splice(4,5),x=>x.tracks.push(x.tracks[0]),x=>x.observedAt-=181000]){
 const other=mixHistory591();other.ingest(latest,now);const raw=structuredClone(archive);alter(raw);other.seedKick(latest.kick,raw,now);assert.equal(compareMix(latest,'aud',now,other).ranked.find(x=>x.r.id==='kick0').growth10,null);
}
altered=structuredClone(frames);const k=altered.kick.entries[0],n=altered.nico.entries[0];k.activePartial=true;k.chatSubscriptionVerified=true;k.webhookActiveWindowSeconds=600;k.webhookActiveSeconds=600;k.webhookActiveReceived=11;k.webhookChatSampledAt=now;n.active10m=null;n.activeEstimate=7;n.activeEstimateAt=now;n.activeEstimateSeconds=600;
out=compareMix(altered,'aud',now);assert.equal(out.stats.kick.referenceAct,1);assert.equal(out.stats.nico.referenceAct,1);assert.equal(out.ranked.find(x=>x.r.id==='kick0').act,null);assert.equal(out.ranked.find(x=>x.r.id==='kick0').referenceAct.value,11);assert.equal(compareMix(altered,'all',now).ranked.length,0);
k.webhookChatSampledAt=now-46000;assert.equal(compareMix(altered,'aud',now).stats.kick.referenceAct,0);
const nicoRAM=mixHistory591(),ramFrame=structuredClone(latest);
for(const r of ramFrame.nico.entries)r.nicoAudienceTrail621={start:r.startedAt,model:r.nicoConcurrentEstimate.model,points:Array.from({length:11},(_,j)=>[now-600000+j*60000,r.nicoConcurrentEstimate.value,'medium'])};
nicoRAM.ingest(ramFrame,now);nicoRAM.seedNico(ramFrame.nico,now);nicoRAM.seedKick(ramFrame.kick,archive,now);out=compareMix(ramFrame,'aud',now,nicoRAM);assert.equal(out.stats.nico.growth5,5);assert.equal(out.stats.nico.growth10,5);assert(out.ranked.filter(x=>x.p==='nico').every(x=>x.g5.ram&&x.g10.ram));assert.equal(compareMix(ramFrame,'growth5',now,nicoRAM).ranked.length,10);
for(const alter of [r=>r.nicoAudienceTrail621.start++,r=>r.nicoAudienceTrail621.model='wrong',r=>r.nicoAudienceTrail621.points[3][2]='low',r=>r.nicoAudienceTrail621.points.at(-1)[1]++,r=>r.nicoAudienceTrail621.points.splice(3,6)]){
 const f=structuredClone(ramFrame);alter(f.nico.entries[0]);const t=mixHistory591();t.ingest(f,now);t.seedNico(f.nico,now);assert.equal(compareMix(f,'aud',now,t).ranked.find(x=>x.r.id===f.nico.entries[0].id).growth10,null);
}
const hold=mixHistory591();for(let i=0;i<6;i++){const at=now-300000+i*60000,f=series(at,i/5);if(i===3)f.nico.entries[0].nicoConcurrentEstimate.initial=true;hold.ingest(f,at);}
assert.equal(compareMix(latest,'growth5',now,hold).ranked.length,0,'low-quality observation breaks continuity');
const gap=mixHistory591();gap.ingest(series(now-300000,0),now-300000);gap.ingest(latest,now);assert.equal(compareMix(latest,'growth5',now,gap).ranked.length,0,'discontinuous observation is not a trend');
const zero=mixHistory591();for(let i=0;i<6;i++){const at=now-300000+i*60000,f=series(at,i/5);if(i===0)f.kick.entries[0].viewers=0;zero.ingest(f,at);}assert.equal(compareMix(latest,'growth5',now,zero).ranked.length,0,'zero base cannot produce percentage');
// Independent boards retain valid evidence even when the other service has stale/partial data.
const independent=structuredClone(frames);
for(const [i,r] of independent.nico.entries.entries())Object.assign(r,{visitors:i*100,visitorsAt:now,visitorsSource:'ニコニコ公式',comments:i*20,commentsAt:now,commentsSource:'公式番組情報',gift:i*1000,giftAt:now,giftSource:'公式ギフト',advertising:i*500,advertisingAt:now,advertisingSource:'公式広告'});
for(const [i,r] of independent.kick.entries.entries())Object.assign(r,{chatSubscriptionVerified:true,webhookChatWindowSeconds:30,webhookChatSampledAt:now,webhookChatReceived:i*4,kickRevenueEstimate:{windowHours:24,subJpy:i*100,kicksJpy:i*200,totalJpy:i*300,partial:false,rate:150,rateDate:new Date(now).toISOString().slice(0,10)}});
let sep=rankServices939(independent,'aud',now);assert.equal(sep.nico.ranked[0].rank,1);assert.equal(sep.kick.ranked[0].rank,1);assert.equal(sep.nico.ranked[0].value,50);assert.equal(sep.kick.ranked[0].value,5000);
sep=rankServices939(independent,'comment',now);assert.equal(sep.nico.ranked[0].value,80);assert.equal(sep.kick.ranked[0].value,16);assert.equal(sep.nico.ranked.at(-1).value,0,'actual sampled zero can rank');assert.match(sep.kick.label,/30秒/);
sep=rankServices939(independent,'visitor',now);assert.equal(sep.nico.ranked.length,5);assert.equal(sep.kick.label,null);assert.equal(sep.kick.ranked.length,0);
sep=rankServices939(independent,'gift',now);assert.equal(sep.nico.ranked[0].unit,'pt');assert.equal(sep.kick.ranked[0].unit,'円（試算）');assert.equal(sep.kick.ranked[0].value,1200);
sep=rankServices939(independent,'ad',now);assert.equal(sep.nico.ranked[0].value,2000);assert.equal(sep.kick.ranked.length,0);
sep=rankServices939(independent,'duration',now);assert.equal(sep.nico.ranked[0].value,1200);assert.equal(sep.nico.ranked[4].rank,1,'ties stay competition ranks');
const partial=structuredClone(independent);partial.nico.entries[0].commentsSource='参考';partial.nico.entries[1].commentsAt=now-181000;partial.kick.entries[0].webhookChatSampledAt=now-46000;partial.kick.entries[1].kickRevenueEstimate.partial=true;
sep=rankServices939(partial,'comment',now);assert.equal(sep.nico.ranked.length,3);assert.equal(sep.kick.ranked.length,4);assert.equal(sep.nico.missing.length,2);
assert.equal(rankServices939(partial,'gift',now).kick.ranked.length,4);
partial.kick.stale=true;sep=rankServices939(partial,'aud',now);assert.equal(sep.nico.ranked.length,5);assert.equal(sep.kick.ranked.length,0);assert.equal(compareMix(partial,'all',now).ranked.length,0);
const duplicate=structuredClone(independent);duplicate.nico.entries.push(duplicate.nico.entries[0]);sep=rankServices939(duplicate,'aud',now);assert.equal(sep.nico.ranked.length,4);assert.equal(sep.nico.excluded,2);
sep=rankServices939(latest,'growth5',now,seeded);assert.equal(sep.kick.ranked.length,5);assert.equal(sep.nico.ranked.length,0);
console.log('Independent service ranks, non-comparable units, explicit zero, stale/partial/duplicate refusal and composite unchanged PASS');

(async()=>{
 const browser=await chromium.launch({headless:true});
 try{for(const width of [1480,390,320]){
  const page=await browser.newPage({viewport:{width,height:900}});let hits=0,historyHits=0;
  await page.route('**/*',route=>{if(!route.request().url().startsWith('https://fixture.test/'))return route.fulfill({status:200,contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/qioAAAAASUVORK5CYII=','base64')});if(route.request().url().endsWith('/api/home-ranking-data')){hits++;return route.fulfill({json:{status:'ok',frames:independent}});}if(route.request().url().endsWith('/api/kick-viewer-observations')){historyHits++;return route.fulfill({json:{status:'ok',observedAt:now,tracks:frames.kick.entries.map(r=>({id:r.id,start:r.startedAt,broadcaster:r.viewerBroadcasterId288,points:Array.from({length:11},(_,j)=>[now-600000+j*60000,r.viewers])}))}});}return route.fulfill({contentType:'text/html',body:pageSource});});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('https://fixture.test/rankings/next/combined');
  await page.locator('#ranked li').first().waitFor();
  await page.getByText('自宅保存観測',{exact:false}).first().waitFor();assert.equal(historyHits,1);assert.equal(await page.locator('#ranked li').count(),10);assert.equal(hits,1);assert.equal(await page.getByRole('button',{name:'視聴規模'}).getAttribute('aria-pressed'),'true');
  await page.getByRole('button',{name:'総合（50:50）'}).click();assert.equal(await page.locator('#ranked li').count(),10);assert.equal(hits,1);
  assert.equal(await page.locator('main .services').getByText('ニコニコ生放送',{exact:true}).count(),1);
  assert.equal(await page.locator('.ranking-masthead .brand-service').count(),2);assert.equal(await page.locator('aside.combined-nav584').count(),1);assert.equal(await page.locator('#sideTop584 li').count(),10);assert.equal(await page.locator('#ranked li .thumb img').count(),10);assert.equal(await page.locator('#ranked li .account-icon img').count(),10);assert.equal(await page.locator('#ranked .podium-badge').count(),4);
  assert.equal(await page.locator('#ranked .card-metrics').count(),10);
  assert(await page.locator('#ranked li a[href^="https://kick.com/"]').count());
  assert(await page.locator('#ranked li a[href^="https://live.nicovideo.jp/"]').count());
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.getByRole('button',{name:'コメント活動'}).click();assert.equal(await page.locator('#ranked li').count(),10);assert.equal(hits,1);
  await page.getByRole('button',{name:'5分勢い',exact:true}).click();assert.equal(await page.locator('#ranked li').count(),0);assert.match(await page.locator('#status').innerText(),/母集団が不足/);assert.match(await page.locator('#model591').innerText(),/5分勢い 100%/);assert.equal(await page.locator('#missing li').count(),10);await page.getByRole('button',{name:'精密総合（40:35:25）',exact:true}).click();assert.match(await page.locator('#model591').innerText(),/視聴 40%.*活動 35%.*5分勢い 25%/s);assert.equal(await page.locator('#ranked li').count(),0);assert.equal(hits,1);await page.getByRole('button',{name:'視聴規模',exact:true}).click();assert.equal(await page.locator('#ranked li').count(),10);
  await page.getByRole('button',{name:'サービス別指標ランキング',exact:true}).click();await page.locator('#separateBoard939').waitFor();assert.equal(await page.locator('#combinedBoard939').isVisible(),false);
  const n=page.locator('[data-service939="nico"]'),k=page.locator('[data-service939="kick"]'),pick=page.locator('#separateMetric939');
  assert.equal(await pick.locator('option').count(),9);assert.equal(await n.locator('[data-rank939="1"]').count(),1);assert.equal(await k.locator('[data-rank939="1"]').count(),1);
  await pick.selectOption('comment');assert.match(await n.innerText(),/累計コメント/);assert.match(await k.innerText(),/受信コメント／30秒/);assert.equal(await n.locator('[data-rank939="1"]').getAttribute('data-value939'),'80');assert.equal(await k.locator('[data-rank939="1"]').getAttribute('data-value939'),'16');
  await pick.selectOption('visitor');assert.equal(await k.locator('.sep-row939').count(),0);assert.match(await k.innerText(),/対象外/);
  await pick.selectOption('gift');assert.match(await n.innerText(),/4000|4,000/);assert.match(await k.innerText(),/1,200 円（試算）/);assert.match(await k.innerText(),/実収益ではない/);
  await page.getByRole('button',{name:'全取得分を表示'}).click();assert.equal(await n.locator('.sep-row939').count(),5);assert.equal(hits,1);assert.equal(historyHits,1);
  await page.getByRole('button',{name:'総合（50:50）',exact:true}).click();assert.equal(await page.locator('#separateBoard939').isVisible(),false);assert.equal(await page.locator('#ranked li').count(),10);assert.equal(hits,1);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.equal(errors.length,0);await page.close();
 }const page=await browser.newPage();await page.route('https://fixture.test/**',r=>r.request().url().endsWith('/api/home-ranking-data')?r.fulfill({json:{status:'unavailable',frames:{}}}):r.fulfill({contentType:'text/html',body:pageSource}));await page.goto('https://fixture.test/rankings/next/combined');await page.getByText('最新データ取得待ち。',{exact:false}).waitFor();assert.equal(await page.locator('#ranked li').count(),0);await page.close();
 }finally{await browser.close();}
 console.log('Combined ranking fairness, ties, missing/stale evidence, separate tabs, official links and 3 widths PASS');
})().catch(e=>{console.error(e);process.exit(1)});
