'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync('rankings/index.html','utf8'),worker=fs.readFileSync('worker.js','utf8');
const shell=JSON.parse(worker.match(/const sharedDashboardShell127=("(?:[^"\\]|\\.)*");/)[1]),script=shell.match(/<script>([^]*?)<\/script>/)[1];
const bundle=JSON.parse(fs.readFileSync('live-ranking-updates/v0.5.183.json','utf8')),stable=JSON.parse(fs.readFileSync('live-ranking-updates/manifest.json','utf8'));
assert.ok(['0.5.182','0.5.183','0.5.184','0.5.185'].includes(stable.version));assert.equal(bundle.version,'0.5.183');
assert.equal(stable.bundle,'v'+stable.version+'.json');
assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync('live-ranking-updates/'+stable.bundle)).digest('hex'),stable.sha256);
for(const f of ['server.cjs','details.cjs'])new Function(bundle.files[f]);
for(const [name,source] of Object.entries(bundle.files))assert.ok(Buffer.byteLength(source)<=512*1024,name+' exceeds original updater limit');assert.ok(bundle.files['details.cjs'].includes('legacy-mobile-light318'));assert.ok(html.includes('content-visibility:auto'));
const helper=html.slice(html.indexOf('function rankMobileLight318('),html.indexOf('function rankRacePlay165('));
const race=(mobile,hidden,reduced)=>new Function('window','document',helper+';return {rankRaceAllowed165,rankRaceCapture165}')({matchMedia:q=>({matches:q.includes('max-width')?mobile:reduced})},{hidden});
assert.equal(race(true,false,false).rankRaceAllowed165(),false);
assert.equal(race(true,false,false).rankRaceCapture165({getClientRects(){throw Error('mobile layout read');}}),null);
assert.equal(race(false,false,false).rankRaceAllowed165(),true);
assert.equal(race(false,true,false).rankRaceAllowed165(),false);
assert.equal(race(false,false,true).rankRaceAllowed165(),false);
function fake(mobile){
 let time=100000,health={status:'offline'},tick,peak=0;const frames=[],events={};
 const screen={append(f){frames.push(f);peak=Math.max(peak,frames.length);}},status={},message={};
 const document={hidden:false,getElementById:id=>({screen,status,message})[id],createElement(){return {style:{},contentWindow:{postMessage(){}},setAttribute(){},remove(){frames.splice(frames.indexOf(this),1);}}},addEventListener(){}};
 const window={matchMedia:()=>({matches:mobile}),location:{origin:'https://example.test'},addEventListener:(k,fn)=>events[k]=fn};
 new Function('window','document','localStorage','Date','setInterval','fetch','AbortSignal',script)(window,document,{getItem:()=>null,setItem(){}},{now:()=>time},fn=>{tick=fn},async()=>({ok:true,json:async()=>health}),{timeout:()=>null});
 return {frames,status,get peak(){return peak},advance:async ms=>{time+=ms;await tick();},setHealth:v=>{health=v},ready(){const frame=frames.find(x=>x.src.startsWith('https://'));events.message({source:frame.contentWindow,origin:'https://kane-nao.tail7d733c.ts.net',data:{type:'kanachin-ranking-ready',kickExtras:true}});}};
}
(async()=>{const m=fake(true);assert.equal(m.frames.length,1);assert.ok(m.frames[0].src.includes('/dashboard'));await m.advance(18000);assert.equal(m.frames.length,1);assert.ok(m.frames[0].src.includes('view=standby'));m.setHealth({status:'online',rankingReady:false});await m.advance(60000);assert.ok(m.frames[0].src.includes('view=standby'));m.setHealth({status:'online',rankingReady:true});await m.advance(30000);assert.equal(m.frames.length,1);assert.ok(m.frames[0].src.includes('/dashboard'));m.ready();assert.equal(m.status.hidden,true);assert.equal(m.peak,1);
 const d=fake(false);assert.equal(d.frames.length,2);d.ready();assert.equal(d.frames.length,1);assert.equal(d.status.hidden,true);
 console.log('Legacy mobile: no concurrent iframes, healthy recovery, no mobile layout reads, desktop behavior and manifest integrity passed');
})().catch(e=>{console.error(e);process.exitCode=1});

{
 const extract=(s,end)=>s.slice(s.indexOf('function nicoEventLabels180(value)'),s.indexOf(end,s.indexOf('function nicoEventLabels180(value)')));
 const home=extract(bundle.files['details.cjs'],'function gnOrisonLink182'),cloud=extract(html,'function gnEvent180');
 assert.equal(home,cloud);
 const normalize=new Function(home+';return nicoEventLabels180')();
 const keys=['202611-giftevent-banner_model','202612-giftevent-demae32','202611-nicoadevent-nabe','202701-giftevent-future'];
 const input={standings:keys.map((key,i)=>({key,title:key,rank:i+1,points:1000+i,period:'unknown'})),catalog162:[{key:keys[1],title:'出前館×ニコニコ 日本語告知'}],rows:[{id:'lv123456',name:'テスト',eventRanks:[{key:keys[0],title:keys[0],rank:1,points:1000}]}]};
 const copy=JSON.stringify(input),out=normalize(input);
 assert.equal(JSON.stringify(input),copy);
 assert.equal(out.standings[0].title,'ニコ生バナーモデルオーディション');assert.equal(out.standings[1].title,'出前館×ニコニコ 日本語告知');
 assert.equal(out.standings[2].title,'ニコニコ鍋奉行祭');assert.equal(out.standings[3].title,'ギフトイベント（1月・名称確認待ち）');
 assert.equal(out.rows[0].eventRanks[0].title,out.standings[0].title);
 for(let i=0;i<keys.length;i++){assert.equal(out.standings[i].key,keys[i]);assert.equal(out.standings[i].rank,i+1);assert.equal(out.standings[i].points,1000+i);assert.equal(out.standings[i].period,'unknown');}
 console.log('Japanese event labels: shared normalization, catalog priority, unknown fallback and unchanged ranking data passed');
}


{
 const begin=html.indexOf('function gnEventBadgeIndex319('),end=html.indexOf('function gnRefreshEventBadges319(',begin);
 assert.ok(begin>=0&&end>begin);
 const guard=html.indexOf('// BEGIN LEGACY EVENT PERIOD GUARD 326'),guardEnd=html.indexOf('// END LEGACY EVENT PERIOD GUARD 326',guard);
 assert.ok(guard>=0&&guardEnd>guard);
 const index=new Function(html.slice(guard,guardEnd)+'\n'+html.slice(begin,end)+';return gnEventBadgeIndex319')();
 const now=Date.parse('2026-12-15T13:00:00Z'),row={key:'202612-giftevent-fixture',userId:'42',rank:1,points:100,at:now,period:'active',metric:'gift'},frame={status:'ok',fetchedAt:new Date(now).toISOString(),entries:[{id:'lv123456',userId:'42'}]},d={status:'ok',eventNews:{standings:[row,{...row,key:'202612-nicoadevent-fixture',metric:'advertising'}]}};
 assert.deepEqual(index(d,frame,now,false).get('42'),{gift:true,ad:true,other:false,live:true,crown:true});
 assert.equal(index({...d,eventNews:{standings:[{...row,rank:3}]}},frame,now,false).get('42').crown,true);
 assert.equal(index({...d,eventNews:{standings:[{...row,rank:4}]}},frame,now,false).get('42').crown,undefined);
 assert.equal(index(d,frame,now,true).get('42').live,false);
 assert.equal(index(d,{...frame,entries:[]},now,false).get('42').live,false);
 assert.equal(index(d,{...frame,entries:[{id:'lv123456',userId:'42',providerKind:'channel'}]},now,false).get('42').live,false);
 assert.equal(index(d,{...frame,fromSnapshot:true},now,false).get('42').live,false);
 assert.equal(index(d,{...frame,entries:[{id:'lv123456',userId:'42',publicProfile:{id:'43'}}]},now,false).get('42').live,false);
 assert.equal(index(d,frame,now+180001,false).size,0);
 assert.equal(index({...d,status:'stale'},frame,now,false).size,0);
 assert.equal(index({...d,eventNews:{standings:[{...row,period:'ended'}]}},frame,now,false).size,0);
 console.log('Event badge: both, live, offline, stale, channel, conflicting identity and ended checks passed');
}
