'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const old=JSON.parse(fs.readFileSync('live-ranking-updates/v0.5.143.json')),v=JSON.parse(fs.readFileSync('live-ranking-updates/v0.5.144-visible-candidate.json'));
assert.equal(v.version,'0.5.144');assert.equal(Object.keys(v.files).length,12);
for(const [k,s] of Object.entries(v.files)){assert.ok(Buffer.byteLength(s)<=524288,k);if(!['details.cjs','server.cjs','dashboard.html','image-relay.cjs'].includes(k))assert.equal(s,old.files[k]);if(k.endsWith('.cjs'))new Function('require','module','exports','__dirname','__filename',s);}
const html=fs.readFileSync('rankings/index.html','utf8'),worker=fs.readFileSync('worker.js','utf8'),d=v.files['details.cjs'];
const shell=JSON.parse(worker.match(/const sharedDashboardShell127=(.*?);\r?\n\/\/ Single source/s)[1]);
assert.match(shell,/if\(e.data.kickExtras!==true\)return;/);
assert.match(v.files['server.cjs'],/kickExtras:!!document.getElementById\('kick-extra172'\)/);
for(const source of [html,d])for(const id of ['kick-extra172','kick-events-placeholder172','kick-news-placeholder172','kick-rank-placeholder172'])assert.ok(source.includes(id),id);
for(const source of [html,shell])for(const m of source.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi))new Function(m[1]);
const ids=new Map();
class Node{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.style={};this.textContent='';}
 set id(v){this._id=v;ids.set(v,this);}get id(){return this._id;}
 append(...nodes){for(const n of nodes){this.children.push(n);n.parentElement=this;}}
 prepend(n){this.children.unshift(n);n.parentElement=this;}
 before(n){const p=this.parentElement;if(!p)throw Error('missing parent');p.children.splice(p.children.indexOf(this),0,n);n.parentElement=p;}
 replaceChildren(...n){this.children=[];this.append(...n);}
 querySelector(q){if(q.startsWith('#'))return this.children.find(n=>n.id===q.slice(1))||null;if(q.includes('kick-events143'))return this.children.find(n=>n.className==='kick-events143')||null;return null;}
 getClientRects(){return [1];}setAttribute(){}addEventListener(){}remove(){ids.delete(this.id);if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(n=>n!==this);}
}
const host=new Node('section');host.id='kick-extra172';for(const id of ['kick-events-placeholder172','kick-news-placeholder172','kick-rank-placeholder172']){const n=new Node('div');n.id=id;host.append(n);}
const document={hidden:false,readyState:'complete',getElementById:id=>ids.get(id)||null,querySelector:()=>null,querySelectorAll:()=>[],createElement:t=>new Node(t),createDocumentFragment:()=>new Node('fragment'),addEventListener(){}};
const fakeFetch=async()=>{throw Error('offline');};
// Model observer registration explicitly in this Node-only DOM fixture.
const observed=[];
class FixtureMutationObserver {
 constructor(callback){assert.equal(typeof callback,'function');this.callback=callback;}
 observe(target,options){observed.push({target,options});}
}
const rankRoot=new Node('ol');
document.querySelectorAll=q=>q==='.rank-list'?[rankRoot]:[];
const rank=html.slice(html.indexOf('function kickGiftRankWidget143()'),html.indexOf('function kickGiftNewsWidget144()'));
const ns=html.indexOf('function kickGiftNewsWidget144()'),ne=html.indexOf('(function(){function init()',ns);
new Function('document','fetch','setInterval','MutationObserver',rank+'\n'+html.slice(ns,ne)+'\nkickGiftRankWidget143();kickGiftNewsWidget144();')(document,fakeFetch,()=>{},FixtureMutationObserver);
assert.equal(observed.length,1);
assert.equal(observed[0].target,rankRoot);
assert.equal(observed[0].options.subtree,true);
assert.equal(observed[0].options.childList,true);
assert.deepEqual(observed[0].options.attributeFilter,['data-kick-gift-card317','data-kick-gift-bid317']);
assert.ok(ids.has('kick-gift-rank143'));assert.ok(ids.has('kick-gift-news144'));assert.equal(ids.has('kick-rank-placeholder172'),false);assert.equal(ids.has('kick-news-placeholder172'),false);
const es=html.indexOf('(function kickEventWidget143(){'),ee=html.indexOf('})();</script>',es);
new Function('document','fetch','setInterval',html.slice(es,ee+5))(document,fakeFetch,()=>{});
assert.ok(host.querySelector('.kick-events143'));assert.equal(ids.has('kick-events-placeholder172'),false);
console.log('Kick static host, missing ranking panel, offline APIs and capability gate passed');

// Timeline parity: stale history is cleared and explicit selection is not changed by hover.
const timeline=source=>source.match(/function thumbTimeline175\(\)\{[\s\S]*?\n\}\)\(\);/)[0];
const timelineScript=timeline(html.replace(/\r\n/g,"\n"));
assert.ok(d.includes(JSON.stringify(timelineScript).slice(1,-1)),'home and public timeline implementations must agree');
assert.ok(timelineScript.includes("else if(selected){selected='';big.removeAttribute('src');label.textContent='';}"));
assert.ok(timelineScript.includes('if(pinned&&!lock)return;'));
assert.ok(timelineScript.includes('if(pinned||(e.pointerType'));

const design=html.replace(/\r\n/g,'\n').match(/<script id="rank-four-modes290">([\s\S]*?)<\/script>/)[0];
assert.ok(d.includes(JSON.stringify(design).slice(1,-1)),'four mode design parity');
for(const mode of ['横型・情報たっぷり','横型・コンパクト','縦型・情報たっぷり','縦型・コンパクト'])assert.ok(design.includes(mode));

// Four-mode controls preserve the existing orientation handler and persisted density.
const modeScript=design.match(/<script[^>]*>([\s\S]*?)<\/script>/)[1];
function mockModeControls(initialLayout,initialDensity){
 const root={dataset:{rankLayout222:initialLayout}},saved=new Map([['kanachin-rank-density-290',initialDensity]]),created=[];let css='';
 function make(){return {dataset:{},attrs:{},style:{setProperty(){}},setAttribute(k,v){this.attrs[k]=v;},addEventListener(k,fn){this.click=fn;}};}
 const legacy=['list','card'].map(layout=>({...make(),dataset:{layout222:layout},click(){root.dataset.rankLayout222=layout;}}));
 const host={querySelector(){return null;},querySelectorAll(){return legacy;},insertBefore(b){created.push(b);}};
 const doc={documentElement:root,readyState:'complete',getElementById:()=>host,createElement:()=>make(),head:{append(n){css=n.textContent;}}};
 new Function('document','localStorage',modeScript)(doc,{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)});
 assert.equal(created.length,4);assert.equal(root.dataset.rankDensity290,initialDensity);
 for(const btn of created){btn.click();assert.equal(root.dataset.rankLayout222+':'+root.dataset.rankDensity290,btn.dataset.layout290);assert.equal(created.filter(b=>b.attrs['aria-pressed']==='true').length,1);assert.equal(btn.attrs['aria-pressed'],'true');assert.equal(saved.get('kanachin-rank-density-290'),root.dataset.rankDensity290);}
 assert.ok(legacy.every(b=>b.hidden));assert.ok(css.includes('270px'));assert.ok(css.includes('[data-clear260=closed] .rank-extra260{display:block!important'));assert.ok(css.includes('var(--medal,#ad7b25)'));
}
mockModeControls('card','compact');mockModeControls('list','full');
console.log('Four modes: control behavior, density persistence and supplementary details CSS passed');


const eventFixture308="<html><head><link rel=\"canonical\" href=\"https://kick.com/events/browse/upcoming/\"></head><body><article class=\"changed-class\"><img src=\"https://content.kick.com/events/fixture.jpg\"><h3>Future Event</h3><a href=\"/DeenTheGreat\">DeenTheGreat</a><button>Remind me</button></article></body></html>";

const parser308=worker.slice(worker.indexOf('function parseKickEvents143('),worker.indexOf('\nlet kickEventsPending308'));
const parse308=new Function(parser308+';return parseKickEvents143;')();
assert.equal(parse308(eventFixture308,'upcoming')[0].host,'deenthegreat');
assert.equal(parse308(eventFixture308.replace('Remind me','Play'),'upcoming'),null);
assert.equal(parse308(eventFixture308.replace('content.kick.com','example.invalid'),'upcoming'),null);
assert.equal(parse308(eventFixture308,'live'),null);
assert.match(worker,/kickEventsDirect308/);
assert.match(worker,/homeThumbnailResponse\(new Request\(relayUrl\)\)/);
const thumbSrc308=html.slice(html.indexOf('function kickThumbLoad('),html.indexOf('\nfunction metric(',html.indexOf('function kickThumbLoad(')));
let timer308,probes308=[];
function img308(tag){const n={children:[],hidden:false,dataset:{},addEventListener(k,f){this[k]=f;},append(...a){this.children.push(...a)}};if(tag==='img')probes308.push(n);return n;}
const states308=new Map();
const thumb308=new Function('kickThumbStates','element','imageUrl','kickExplicitImage','setTimeout','clearTimeout',thumbSrc308+';return kickThumbnail;')(states308,img308,v=>v||'',()=>'',fn=>{timer308=fn;return 1},()=>{});
const box308=thumb308({id:'test',kickStreamId:'1',startedAt:'start',home:true,thumbnail:'https://images.kick.com/fixture.webp'});
const firstProbe308=probes308[1];timer308();const secondProbe308=probes308[2];firstProbe308.load();
assert.equal(box308.children[1].hidden,true,'late response ignored');
secondProbe308.load();assert.equal(box308.children[1].hidden,false);assert.match(box308.children[1].src,/home-ranking-thumbnail/);
const newer308=thumb308({id:'test',kickStreamId:'2',startedAt:'start2'});assert.ok(newer308!==box308);assert.equal(newer308.children[1].hidden,true);
console.log('Kick emergency: changed event cards, case-insensitive host, cold edge relay, timeout fallback, stale image isolation PASS');


async function testKickIndependentEvents308(){
 const parser=worker.slice(worker.indexOf('function parseKickEvents143('),worker.indexOf('\nlet kickEventsPending308'));
 const safe=worker.slice(worker.indexOf('function safeKickEvents143('),worker.indexOf('function parseKickEvents143('));
 const cf=worker.slice(worker.indexOf('let kickEventsPending308'),worker.indexOf('\nasync function cfThumbHistory175('));
 const store=new Map();let blocked=false,calls=0;
 const fakeRead=async url=>{calls++;if(url==='https://kick.com/events/browse/upcoming'&&!blocked)return eventFixture308;throw Error('offline');};
 const json=x=>({json:async()=>x,clone(){return this;}});
 const fakeCache={default:{match:async k=>store.get(k.url),put:async(k,v)=>{store.set(k.url,v);}}};
 const route=new Function('fetchBounded','HOME_RANKING_ORIGIN','caches','json','URL','Request',safe+parser+'\n'+cf+'\nreturn cfKickEvents143;')(fakeRead,'https://home.invalid',fakeCache,json,URL,Request);
 const request=new Request('https://test.invalid/api/kick-events');
 const a=await (await route(request)).json();
 assert.equal(a.upcoming.status,'ok');assert.equal(a.upcoming.rows[0].host,'deenthegreat');assert.equal(a.live.status,'unavailable');assert.equal(calls,3);
 store.delete('https://test.invalid/__cache/kick-events308');blocked=true;
 const z=await (await route(request)).json();assert.equal(z.upcoming.status,'stale');assert.equal(z.upcoming.rows.length,1);
 console.log('Independent official event read and explicitly stale last-good fallback PASS');
}
testKickIndependentEvents308().catch(e=>{console.error(e);process.exitCode=1;});

const liveFixture309="<html><head><link rel=\"canonical\" href=\"https://kick.com/events/browse/live\"></head><body><article class=\"changed-class\"><a href=\"/events/example\"><h3>Live event</h3></a><img src=\"https://content.kick.com/events/fixture.jpg\"><span>Participating channels</span><a href=\"/events/example?no-embedded-player=1&amp;c=host\" aria-label=\"host\">host</a></article></body></html>";
assert.equal(parse308(liveFixture309,'live')[0].title,'Live event');assert.deepEqual(parse308(liveFixture309,'live')[0].liveChannels,[]);assert.equal(parse308(liveFixture309.replace('Participating channels','Other'),'live'),null);


// Official canonical links and warm-cache relay regressions.
const absoluteEvent310=eventFixture308.replace('href="/DeenTheGreat"','href="https://kick.com/DeenTheGreat/"');
assert.equal(parse308(absoluteEvent310,'upcoming')[0].host,'deenthegreat');
assert.equal(parse308(absoluteEvent310.replace('https://kick.com/DeenTheGreat/','https://example.invalid/DeenTheGreat/'),'upcoming'),null);
assert.equal(parse308(liveFixture309.replace('href="/events/example"','href="https://kick.com/events/example/"'),'live')[0].url,'https://kick.com/events/example');
async function testKickRedirectAndWarmRelay310(){
 const fetchCode=worker.slice(worker.indexOf('async function fetchBounded('),worker.indexOf('async function kickToken('));
 let calls=[];
 const mockFetch=async target=>{calls.push(target.href);return calls.length===1?new Response(null,{status:301,headers:{location:'/events/browse/upcoming/'}}):new Response('ok');};
 const read=new Function('fetch','MAX_BYTES',fetchCode+';return fetchBounded;')(mockFetch,1024);
 assert.equal(await read('https://kick.com/events/browse/upcoming'),'ok');
 assert.deepEqual(calls,['https://kick.com/events/browse/upcoming','https://kick.com/events/browse/upcoming/']);
 for(const location of ['https://example.invalid/events/browse/upcoming/','/events/browse/live/','/events/browse/upcoming/?next=1']){
  const reject=new Function('fetch','MAX_BYTES',fetchCode+';return fetchBounded;')(async()=>new Response(null,{status:301,headers:{location}}),1024);
  await assert.rejects(reject('https://kick.com/events/browse/upcoming'),/HTTP 301/);
 }
 const fn=worker.slice(worker.indexOf('async function liveThumbnail('),worker.indexOf('function retainNicoStats('));
 const ranking={entries:[{id:'fixture',thumbnail:'https://images.kick.com/fixture.webp',thumbnailVerified:true}]};
 let order=[];
 const fakeCache={default:{match:async k=>k.url.includes('/rank-fixture')?new Response(JSON.stringify(ranking)):null,put:async()=>{}}};
 const live=new Function('caches','homeKickThumbnailRows261','rankingCacheKeys','imageCandidates','validatedThumb','thumbnailResponse','homeThumbnailResponse','kickProxyImage','kickChikuwaImages','kickReferenceImages','kickEndpointImages',fn+';return liveThumbnail;')(
  fakeCache,()=>[],origin=>[new Request(origin+'/rank-fixture')],(...v)=>v.filter(Boolean),v=>v,async()=>{order.push('cdn');return null;},async request=>{order.push('relay');assert.equal(new URL(request.url).searchParams.get('id'),'fixture');return new Response('image',{headers:{'content-type':'image/jpeg'}});},v=>v,async()=>{order.push('listing');return [];},async()=>{order.push('reference');return [];},async()=>{order.push('detail');return [];});
 const image=await live(new Request('https://test.invalid/api/live-thumbnail?service=kick&id=fixture'));
 assert.equal(image.status,200);assert.deepEqual(order,['cdn','listing','reference','detail','detail','relay']);assert.equal(image.headers.get('cross-origin-resource-policy'),'cross-origin');
 console.log('Kick canonical redirect, same-origin links and warm-cache image relay PASS');
}
testKickRedirectAndWarmRelay310().catch(e=>{console.error(e);process.exitCode=1;});

 // Startup shell must paint standby immediately, not wait for home postMessage.
 const shell312=JSON.parse(worker.match(/^const sharedDashboardShell127=(.*);$/m)[1]);
 const script312=shell312.match(/<script>([\s\S]*?)<\/script>/)[1];
 const events312={},frames312=[];
 const nodes312={screen:{append(n){frames312.push(n);}},status:{},message:{}};
 const doc312={getElementById:k=>nodes312[k],createElement:()=>({style:{},setAttribute(){},remove(){this.removed=true;},contentWindow:{postMessage(data,origin){this.sent={data,origin};}}}),addEventListener(){},hidden:false};
 new Function('document','window','setInterval','fetch',script312)(doc312,{location:{origin:'https://test.invalid'},addEventListener(k,f){events312[k]=f;}},()=>{},()=>{throw Error('unexpected fetch');});
 assert.equal(frames312.length,2);assert.match(frames312[0].src,/view=standby/);assert.equal(frames312[0].hidden,false);assert.equal(frames312[1].style.visibility,'hidden');
 events312.message({origin:'https://test.invalid',source:frames312[0].contentWindow,data:{type:'kanachin-rank-view-changed',view:'kick'}});assert.equal(frames312[1].contentWindow.sent.data.view,'kick');
 events312.message({origin:'https://example.invalid',source:frames312[1].contentWindow,data:{type:'kanachin-ranking-ready',kickExtras:true}});assert.equal(frames312[0].removed,undefined);
 events312.message({origin:'https://kane-nao.tail7d733c.ts.net',source:frames312[1].contentWindow,data:{type:'kanachin-ranking-ready',kickExtras:false}});assert.equal(frames312[0].removed,undefined);
 events312.message({origin:'https://kane-nao.tail7d733c.ts.net',source:frames312[1].contentWindow,data:{type:'kanachin-ranking-ready',kickExtras:true}});assert.equal(frames312[0].removed,true);assert.equal(frames312[1].style.visibility,'visible');
 assert.match(html,/requestStartupSnapshot312\(\);void checkEnhanced\(\)/);
 assert.match(html,/Date\.parse\(data\.fetchedAt\)<Date\.parse\(newest312\.fetchedAt\)/);
 console.log('Immediate standby, trusted home handoff, startup snapshot and stale response protection PASS');

 assert.ok(!html.includes('setRankView(savedView==="kick"?"all":savedView)'));assert.match(html,/rank-view-bridge314/);assert.equal(frames312[1].contentWindow.sent.data.view,'kick');
