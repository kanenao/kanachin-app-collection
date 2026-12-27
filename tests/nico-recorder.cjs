'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const {DatabaseSync}=require('node:sqlite');
const {createEngine,consoleServer,publicLive,config,allowed,captureVideo}=require('../rankings/nico-recorder.cjs');
const comments=require('../rankings/nico-program-comments-497.cjs');
const html=fs.readFileSync('rankings/nico-recorder.html','utf8');
const {once}=require('node:events');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nico-local-'));
const now=Math.floor(Date.now()/1000)*1000,start=now-600000;
let tick=now,capacity=70,engine,server,programs;
const c={enabled:true,authorized:true,targets:'all',quality:'worst',limit:3,reserve:20};
const setup={dir,comments,clock:()=>tick,check:async()=>[],headroom:()=>3,space:()=>capacity};
const id='lv100000';
const defer=()=>new Promise(r=>setImmediate(r));
async function test(){
 new Function(html.split('<script>')[1].split('</script>')[0]);
 const archive=require('../live-ranking-updates/v0.5.234.json').files['image-relay.cjs'];
 const pos=archive.indexOf('const archive446=(()=>{'),end=archive.indexOf('module.exports.archive446=archive446;',pos);
 const index=new Function('require','__dirname',archive.slice(pos,end)+';return archive446;')(require,dir).build({dir,clock:()=>tick});
 const broadcasts=Array.from({length:157},(_,i)=>({id:'lv'+(100000+i),title:'テスト番組 '+i,provider:'配信者',kind:'community',profileKind:'community',profileId:String(i+120),start}));
 index.observe(broadcasts,now);index.close();
 programs=new DatabaseSync(path.join(dir,'nico-program-archive-v1.sqlite'));
 programs.prepare("UPDATE programs SET end=? WHERE id='lv100156'").run(now);
 const watch=(program={},condition={})=>'<script id="embedded-data" data-props="'+JSON.stringify({
  program:{nicoliveProgramId:id,beginTime:start/1000,status:'ON_AIR',isPrivate:false,...program},
  programWatch:{condition:{needLogin:false,...condition}},site:{relive:{webSocketUrl:'wss://a.live2.nicovideo.jp/watch/'+id}}}).replaceAll('"','&quot;')+'"></script>';
 assert(publicLive(watch(),broadcasts[0],comments));
 for(const bad of [watch({isPrivate:true}),watch({status:'ENDED'}),watch({isMemberOnly:true}),watch({isPaid:true}),watch({isEncrypted:true}),watch({nicoliveProgramId:'lv444444'}),watch({beginTime:start}),watch({},{needLogin:true}),watch({},{needTicket:true}),watch({},{canWatch:false})])assert(!publicLive(bad,broadcasts[0],comments));
 for(const params of [{limit:0},{limit:5601},{limit:1.2},{authorized:false},{targets:'http://x/'},{targets:'../lv12345'},{reserve:0},{quality:'--output=/tmp'}])assert.throws(()=>config({...c,...params}));
 assert(allowed(broadcasts[0],config({...c,targets:'user:120'})));
 assert(!allowed(broadcasts[0],config({...c,targets:'ch120'})));
 const started=[],stopped=[],seen=[];
 const sample=async row=>{seen.push(row.id);return Array.from({length:row.id===id?503:1},(_,i)=>({body:'コメント'+i,key:String(i).padStart(64,'0'),at:start+6000}));};
 const record=({row,onBytes})=>{
  started.push(row.id);onBytes(tick);
  let done;const result=new Promise(r=>done=r);
  return {done:result,stop(){stopped.push(row.id);done({ok:true,saved:0});},last:()=>tick};
 };
 engine=createEngine({...setup,verify:async row=>row.id!=='lv100002',record,sample});
 await engine.tick();assert.equal(started.length,0);assert.equal(seen.length,0);
 engine.save(c);await engine.tick();await defer();await engine.tick();await defer();
 const list=()=>engine.list(new URLSearchParams());
 assert.equal(list().targets,156);assert.equal(list().recording,3);assert.equal(started.length,3);
 assert.ok(!started.includes('lv100002'));assert.equal(engine.detail(id).comments,503);
 assert.equal(engine.list(new URLSearchParams({page:5})).rows.length,7);
 assert.ok(seen.some(x=>!started.includes(x)));
 const first=engine.chatPage(id,new URLSearchParams());assert.equal(first.rows.length,500);assert(first.more);
 const last=first.rows.at(-1);const next=engine.chatPage(id,new URLSearchParams({from:last.at,after:last.seq}));assert.equal(next.rows.length,3);
 assert(!JSON.stringify(list()).includes('コメント0'));assert(!('entry' in last));
 tick+=19500;await engine.tick();await defer();assert.equal(engine.detail(id).comments,503);
 programs.prepare('UPDATE programs SET end=? WHERE id=?').run(tick,id);
 await engine.tick();await defer();await engine.tick();await defer();
 assert(stopped.includes(id));assert.equal(started.length,4);
 capacity=5;await engine.tick();await defer();assert.equal(list().recording,0);assert.match(list().warning,/空き容量/);
 await engine.close();capacity=80;
 engine=createEngine({...setup,verify:async()=>false,record,sample});assert.equal(list().settings.enabled,true);
 engine.save({enabled:false});assert.equal(list().settings.enabled,false);
 // 601 visible live programs, simulated jobs and a full round of comments.
 await engine.close();
 const moreIndex=new Function('require','__dirname',archive.slice(pos,end)+';return archive446;')(require,dir).build({dir,clock:()=>tick});
 moreIndex.observe(Array.from({length:446},(_,i)=>({...broadcasts[0],id:'lv'+(101000+i)})),tick);
 moreIndex.close();
 const sampleSet=new Set();let memory=0;
 engine=createEngine({...setup,verify:async()=>true,record,headroom:()=>memory,
  sample:async row=>{sampleSet.add(row.id);return [{body:'ok',at:tick,key:'c'.repeat(64)}]}});
 engine.save({...c,limit:5600});await engine.tick();await defer();
 assert.equal(list().targets,601);assert.equal(list().recording,0);assert.match(list().warning,/メモリ/);
 memory=3;
 for(let i=0;i<315;i++){
  tick+=3000;
  if(i%40===0)programs.prepare('UPDATE programs SET lastSeen=? WHERE end IS NULL').run(tick);
  await engine.tick();await defer();
  if(i===0){assert.equal(list().recording,3);assert.equal(list().pending,598);}
 }
 assert.equal(list().recording,601);assert.equal(list().pending,0);assert.equal(sampleSet.size,601);
 engine.save({enabled:false});await defer();assert.equal(list().running,0);
 const db=new DatabaseSync(path.join(dir,'nico-local-recording-index-v1.sqlite'));
 const dest=path.join(dir,'nico-local-recording-archive');
 const input=()=>cp.spawn('ffmpeg',['-loglevel','error','-f','lavfi','-i','testsrc2=size=320x180:rate=12','-f','lavfi','-i','anullsrc=r=44100:cl=mono','-t','5','-g','12','-c:v','libx264','-preset','ultrafast','-c:a','aac','-f','mpegts','pipe:1']);
 const v=captureVideo({row:{id,start},db,dest,onBytes:()=>{},seconds:2,source:input});
 const out=await v.done;assert(out.ok);assert.equal(out.saved,3);
 const clips=engine.detail(id).clips;assert.equal(clips.length,3);assert(clips[1].at>clips[0].at);
 assert.equal(engine.list(new URLSearchParams({mode:'saved'})).rows.length,1);
 for(const x of clips){
  const file=engine.media(x.key).file;
  const streams=cp.execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_type','-of','csv=p=0',file],{encoding:'utf8'});
  assert.match(streams,/video/);assert.match(streams,/audio/);
 }
 const file=engine.media(clips[0].key).file;
 assert.equal(engine.media('../secrets'),undefined);db.close();
 server=consoleServer(engine,html);server.listen(0,'127.0.0.1');await once(server,'listening');
 const url='http://127.0.0.1:'+server.address().port;
 const req=(p,headers={})=>fetch(url+p,{headers});
 assert.equal((await req('/list',{origin:'https://untrusted.invalid'})).status,403);
 assert.equal((await req('/program?id='+id,{'x-forwarded-for':'127.0.0.1'})).status,403);
 assert.equal((await req('/comments?id='+id,{'sec-fetch-site':'cross-site'})).status,403);
 assert.equal((await req('/video/'+clips[0].key,{range:'bytes=99999999-'})).status,416);
 const r=await req('/video/'+clips[0].key,{range:'bytes=4-7'});assert.equal(r.status,206);assert.equal(await r.text(),'ftyp');
 const tail=await req('/video/'+clips[0].key,{range:'bytes=-10'});assert.equal((await tail.arrayBuffer()).byteLength,10);
 const change=(body,headers)=>fetch(url+'/settings',{method:'POST',headers,body:JSON.stringify(body)});
 assert.equal((await change(c,{'content-type':'application/json'})).status,403);
 const headers={origin:url,'content-type':'application/json','x-archive-local':'1'};
 assert.equal((await change({...c,authorized:false},headers)).status,400);
 assert.equal((await change({enabled:false},headers)).status,200);
 const json=await (await req('/program?id='+id)).json();
 assert.equal(json.clips.length,3);assert(!JSON.stringify(json).includes(dir));
 fs.unlinkSync(file);fs.symlinkSync(path.join(dir,'nico-program-archive-v1.sqlite'),file);
 assert.equal((await req('/video/'+clips[0].key)).status,404);
 console.log('PASS opt-in, 156 live candidates + 601 simulated recordings and comment coverage, low-memory pause, eligibility, concurrency, stop/retry, low disk, comments, restart, FFmpeg audio+video, ranges, localhost privacy');
}
test().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{server?.close();await engine?.close();programs?.close();fs.rmSync(dir,{recursive:true,force:true});});
