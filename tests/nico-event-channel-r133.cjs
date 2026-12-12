const assert=require('node:assert/strict'),fs=require('node:fs');
const w=fs.readFileSync('worker.js','utf8'),h=fs.readFileSync('rankings/index.html','utf8');
const start=w.indexOf('function officialEventUrl120'),end=w.indexOf('function freshGiftTime122',start);
const f=new Function('clean',w.slice(start,end)+';return {cfNicoEventRows121,cfCollectGiftEvents121};')((x,n)=>typeof x==='string'?x.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,n):'');
const html='<table><tr><td>1位</td><td><a href="https://www.nicovideo.jp/user/123">A</a></td><td>12,345 pt</td></tr></table>';
assert.equal(f.cfNicoEventRows121(html)[0].points,12345);
assert.equal(f.cfNicoEventRows121('<li><a href="/user/123">A</a>1位 3pt 4pt</li>').length,0);
const now=Date.parse('2026-11-29T03:00:00+09:00'),campaign='https://koken.nicovideo.jp/campaign/event/202611-kohaku-aka',rank='https://audition.nicovideo.jp/embedded/ranking?key=gift-test&max_item_size=25&fixed_result=false';
(async()=>{const e=await f.cfCollectGiftEvents121(async u=>u===campaign?'<div data-url="'+encodeURIComponent('https://audition.nicovideo.jp/embedded/ranking?key=gift-test')+'"></div>':u===rank?html:'','',null,now);assert.equal(e.events.find(x=>x.status==='ok').rows[0].points,12345);console.log('r133 encoded link and HTML rows, channel fallback checks passed');})().catch(e=>{console.error(e);process.exitCode=1;});

(async()=>{const article='https://blog.nicovideo.jp/niconews/15106',calls=[];const e=await f.cfCollectGiftEvents121(async u=>{calls.push(u);if(u==='https://blog.nicovideo.jp/niconews/')throw Error('HTTP 403');if(u===article)return '<iframe src="'+rank+'"></iframe>';if(u===rank)return html;return '';},'',null,now);assert.equal(e.events.find(x=>x.status==='ok').rows[0].points,12345);assert.ok(calls.includes(article));assert.ok(!calls.includes('https://blog.nicovideo.jp/niconews/'));console.log('r134 direct official article discovery passed');})().catch(e=>{console.error(e);process.exitCode=1;});

(async()=>{const asset='https://koken.nicovideo.jp/campaign/assets/js/index-B-HtaJbc.js',annual='https://audition.nicovideo.jp/embedded/ranking?key=202611-kohaku-aka&max_item_size=25&fixed_result=false';const e=await f.cfCollectGiftEvents121(async u=>u===campaign?'<script src="/campaign/assets/js/index-B-HtaJbc.js"></script>':u===asset?'<script src="https://audition.nicovideo.jp/web-components/entries/ranking.js?key=202611-kohaku-aka&amp;max_item_size=24"></script>':u===annual?html:'','',null,now);assert.ok(!e.events.some(x=>x.url===annual));for(const id of ['15102','15104'])assert.ok(e.events.some(x=>x.url==='https://blog.nicovideo.jp/niconews/'+id&&x.status==='link-only'));console.log('r136 broken annual routes excluded');})().catch(e=>{console.error(e);process.exitCode=1;});

{const start=w.indexOf('function independentNicoScore138'),end=w.indexOf('function adaptiveNicoOverall',start);const score=new Function(w.slice(start,end)+';return independentNicoScore138;')();const t=1800000000000,r={visitors:100,comments:200,advertising:300,gift:10,startedAt:t-600000};const x=score([{...r,id:'a',activeEstimate:80,activeEstimateAt:t},{...r,id:'b',active10m:1}],t);assert.equal(x.rows[0].id,'a');assert.equal(x.rows[0].scoreUsed,5);assert.equal(x.rows[0].scoreEstimated,1);console.log('r136 five metric independent score passed');}

(async()=>{
 const section=(start,end)=>{const a=h.indexOf(start),b=h.indexOf(end,a+start.length);assert.ok(a>=0&&b>a);return h.slice(a,b);};
 const requests=[],direct='https://example.invalid/program.jpg';
 const normal=new Function('document','fetch','AbortController','setTimeout','clearTimeout',section('async function nicoFetchFrame(','function startNicoPreview(')+';return nicoFetchFrame;')({hidden:false},async(url)=>{requests.push(url);return {ok:false};},class{constructor(){this.signal={};}abort(){}},()=>0,()=>{});
 const state={id:'lv123456',frames:[],direct:[direct],img:{hidden:true},message:{}};
 await normal(state);assert.match(requests[0],/^\/api\/live-thumbnail\?service=nico&id=lv123456&slot=\d+$/);assert.equal(state.img.src,direct);assert.equal(state.img.hidden,false);assert.equal(state.loading,false);
 await normal(state,true);assert.match(requests[1],/^\/api\/live-thumbnail\?service=nico&id=lv123456&preview=1&slot=\d+$/);
 const make=()=>({style:{},append(){},addEventListener(k,fn){this[k]=fn;},getAttribute(k){return this[k];}});
 const states=new Map();
 const enhanced=new Function('enhancedThumbs','element','enhancedChannelTarget121','enhancedNicoImages120','imageUrl','kickExplicitImage',section('function enhancedThumbnail(','function setEnhancedMode(')+';return enhancedThumbnail;')(states,make,()=>({url:'',only:false}),()=>[direct],()=>null,()=>null);
 enhanced({id:'lv123456'},'nico');const e=states.get('nico:lv123456');assert.equal(e.img.src,direct);
 e.img.error();assert.match(e.img.src,/^\/api\/home-ranking-thumbnail\?service=nico&id=lv123456&slot=\d+$/);
 e.img.error();assert.equal(e.img.src,'/api/live-thumbnail?service=nico&id=lv123456');
 e.img.error();assert.equal(e.msg.hidden,false);assert.equal(e.img.style.opacity,'0');
 console.log('Nico ordinary and enhanced thumbnail relay/fallback behavior passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
