'use strict';
const a=require('node:assert/strict'),{thumb,createEnricher,kickDetail}=require('./thumbnails.cjs'),{kickDashboard294}=require('./details.cjs');
const s3='https://kick-prod-videos-30-day.s3.us-west-2.amazonaws.com/thumbnails/livestream/one/two/video_thumbnail/frame.webp';
a.equal(thumb('kick',s3),s3);a.equal(thumb('kick',s3.replace('/video_thumbnail/','/avatar/')),'');a.equal(thumb('kick',s3.replace('kick-prod-videos-30-day','unrelated-bucket')),'');
const now=Date.now(),row={id:'fixture',startedAt:new Date(now-60000).toISOString(),kickStreamId:'12345',thumbnail:'https://images.kick.com/video_thumbnails/fixture/dead/thumbnail.webp'};
const data={slug:'fixture',livestream:{id:12345,is_live:true,thumbnail:{url:s3}}};a.deepEqual(kickDetail(data,row),[s3]);
(async()=>{let calls=0;const e=createEnricher(async()=>{calls++;return JSON.stringify(data)});await e.run('kick',[row],now);a.equal(calls,1);a.deepEqual(e.get('kick',row,now),[s3]);a.deepEqual(e.get('kick',{...row,kickStreamId:'12346'},now),[]);await e.run('kick',[row],now+1000);a.equal(calls,1);console.log('Kick expired candidate renewal, stream separation and official S3 image path passed');})().catch(e=>{console.error(e);process.exitCode=1});
const html=kickDashboard294('<script>const metricKeys={};function imageFor(kind,r){return null;}</script>');a.ok(html.includes("if(kind==='kick')return kickImage294(r)"));const source=html.match(/<script>([^]*?)<\/script>/)[1];new Function(source);
let timers=[],probes=[];function Img(){probes.push(this)}const el=()=>({children:[],append(...x){this.children.push(...x)}});let nowMs=100000;const f=new Function('Image','el','setTimeout','clearTimeout','Date','imageNodes',source+';return imageFor;')(Img,el,fn=>{timers.push(fn);return timers.length},()=>{},{now:()=>nowMs},new Map());
const entry=f('kick',{id:'fixture',kickStreamId:'1'});a.ok(probes[0].src.startsWith('/api/thumbnail'));probes[0].onerror();a.ok(probes[1].src.includes('/api/live-thumbnail'));probes[1].onload();a.equal(entry.box.children[0].hidden,false);nowMs+=61000;f('kick',{id:'fixture',kickStreamId:'1'});probes[2].onerror();probes[3].onerror();a.equal(entry.box.children[0].hidden,false);a.notEqual(f('kick',{id:'fixture',kickStreamId:'2'}).box,entry.box);
console.log('Kick empty candidate retry, last good display and new stream isolation passed');

;{
 // A timed-out request may still report a late load. It must never replace
 // the next successful source or clear the current request's timer.
 let clock=200000,seq=0;const pending=new Map(),images=[];
 function Probe(){images.push(this);}
 const make=(tag,value)=>({textContent:value,children:[],append(...nodes){this.children.push(...nodes);}});
 const render=new Function('Image','el','setTimeout','clearTimeout','Date','imageNodes',source+';return imageFor;')(
  Probe,make,(fn,ms)=>{const id=++seq;pending.set(id,{fn,ms});return id;},id=>pending.delete(id),{now:()=>clock},new Map());
 const r={id:'timeout-fixture',kickStreamId:'1',thumbnail:'https://images.kick.com/video_thumbnails/fixture/expired/thumbnail.webp'};
 const view=render('kick',r),first=images[0],initial=[...pending.values()][0];
 a.equal(initial.ms,6000);initial.fn();
 a.equal(images.length,2);a.ok(images[1].src.startsWith('/api/thumbnail'));
 first.onload();a.equal(view.box.children[0].hidden,true);a.equal(pending.size,1);
 images[1].onload();a.equal(view.box.children[0].src,images[1].src);a.equal(pending.size,0);
 first.onerror();a.equal(images.length,2);
 clock+=61000;render('kick',r);a.equal(images.length,3);a.ok(images[2].src.startsWith('/api/thumbnail'));
 const replacement=render('kick',{...r,kickStreamId:'2'});
 a.notEqual(replacement.box,view.box);a.equal(replacement.box.children[0].hidden,true);
 images[2].onload();a.equal(replacement.box.children[0].hidden,true);
 console.log('Kick timeout, late callback, relay refresh and cross-stream isolation passed');
}
