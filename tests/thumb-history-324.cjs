'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm'),{spawn}=require('node:child_process');
(async()=>{
const worker=fs.readFileSync('worker.js','utf8'),start=Date.now()-25*3600000,frames=Array.from({length:247},(_,i)=>({id:(i+1).toString(16).padStart(32,'0'),at:start+1000+i*60000,elapsed:1+i*60}));
function fixture(params){
 const before=Number(params.get('before'))||Infinity,after=Number(params.get('after'))||0,asc=params.get('order')==='asc'||after>0,eligible=frames.filter(f=>f.at<before&&f.at>after),page=asc?eligible.slice(0,120):eligible.slice(-120);
 return {schema:1,startedAt:start,frames:page,total:frames.length,firstAt:frames[0].at,lastAt:frames.at(-1).at,olderBefore:page.length&&page[0].at>frames[0].at?page[0].at:null,newerAfter:page.length&&page.at(-1).at<frames.at(-1).at?page.at(-1).at:null,unlimited:true};
}
const seenUrls=[],relay=vm.runInNewContext(worker.slice(worker.indexOf('async function cfThumbHistory175('))+';cfThumbHistory175',{URL,Request,Response,Date,HOME_RANKING_ORIGIN:'https://home.example',json:(x,status)=>new Response(JSON.stringify(x),{status}),fetchBounded:async url=>{seenUrls.push(url);return JSON.stringify(fixture(new URL(url).searchParams));}});
const base='https://fixture.local/api/thumb-history?platform=niconico&id=lv123456&start='+start;
const first=await(await relay(new Request(base+'&order=asc'))).json();assert.deepEqual(first.frames,frames.slice(0,120));assert.equal(first.olderBefore,null);assert.equal(first.firstAt,frames[0].at);assert.equal(first.lastAt,frames.at(-1).at);
const second=await(await relay(new Request(base+'&after='+first.newerAfter))).json();const third=await(await relay(new Request(base+'&after='+second.newerAfter))).json();assert.equal(third.newerAfter,null);assert.deepEqual([...first.frames,...second.frames,...third.frames],frames);
const last=await(await relay(new Request(base+'&order=desc'))).json();assert.equal(last.frames.at(-1).id,frames.at(-1).id);const previous=await(await relay(new Request(base+'&before='+last.olderBefore))).json();assert.ok(previous.frames.at(-1).at<last.frames[0].at);assert.ok(seenUrls.every(u=>u.includes('&start='+start)));
assert.equal((await relay(new Request(base+'&before='+start+'&after='+start))).status,400);assert.equal((await relay(new Request(base+'&order=invalid'))).status,400);
const channelFrame={...frames[0],sourceKind:'official-channel-thumbnail'};const channelRelay=vm.runInNewContext(worker.slice(worker.indexOf('async function cfThumbHistory175('))+';cfThumbHistory175',{URL,Request,Response,Date,HOME_RANKING_ORIGIN:'https://home.example',json:(x,status)=>new Response(JSON.stringify(x),{status}),fetchBounded:async()=>JSON.stringify({...fixture(new URL(base).searchParams),frames:[channelFrame],total:1,firstAt:channelFrame.at,lastAt:channelFrame.at})});assert.equal((await(await channelRelay(new Request(base))).json()).frames[0].sourceKind,'official-channel-thumbnail');
console.log('Worker thumbnail relay: validated exact session and oldest/newest bidirectional 247 images, no duplicates or gaps');
const stage=process.env.THUMB324_STAGE;if(!stage)return;
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'thumb-history324-')),port=32004;
let server;
try{
 const {DatabaseSync}=require('node:sqlite');const legacy=new DatabaseSync(path.join(dir,'thumbnail-history-v2.sqlite'));legacy.exec('CREATE TABLE frames(id TEXT PRIMARY KEY, session TEXT NOT NULL, at INTEGER NOT NULL, hash TEXT NOT NULL, type TEXT NOT NULL, body BLOB NOT NULL)');legacy.close();const {createDiskFrameHistory168}=require(path.join(stage,'details.cjs')),store=createDiskFrameHistory168({dir,imageType:()=> 'image/jpeg',minFree:0});
 const old={id:'example',startedAt:start},other={id:'example',startedAt:start-26*3600000};
 const relay438=require(path.join(stage,'image-relay.cjs')),id='lv123456',thumb='https://listing-thumbnail.live.nicovideo.jp/?image=prod-lv123456%2Fthumbnail_123.jpg&w=640&h=360',channel={id,startedAt:start,providerKind:'channel',channelId:'1234',thumbnail:thumb},icon='https://secure-dcdn.cdn.nimg.jp/comch/channel-icon/128x128/ch1234.jpg',own='https://img.cdn.nimg.jp/s/nicochannel/live/1234/abc-def.jpg/128x128l_FFFFFFFF';
 assert.equal(relay438.historyNicoSource438(channel,thumb),'official-channel-thumbnail');assert.equal(relay438.historyNicoSource438({...channel,thumbnail:icon},icon),'');assert.equal(relay438.historyNicoSource438({...channel,thumbnail:thumb.replace('lv123456','lv999999')},thumb.replace('lv123456','lv999999')),'');assert.equal(relay438.historyNicoSource438({...channel,providerKind:'user'},thumb),'');assert.equal(relay438.historyNicoSource438({...channel,thumbnail:own},own),'official-channel-thumbnail');assert.equal(relay438.historyNicoSource438({...channel,thumbnail:own.replace('/1234/','/9999/')},own.replace('/1234/','/9999/')),'');
 const body=i=>Buffer.from([255,216,255,224,0,16,74,70,73,70,0,1,i>>8,i&255,255,217]);
 for(let i=0;i<247;i++)assert.ok(store.add('kick',old,{type:'image/jpeg',body:body(i)},frames[i].at));
 assert.ok(store.add('kick',other,{type:'image/jpeg',body:body(250)},other.startedAt+1000));assert.ok(store.add('niconico',channel,{type:'image/jpeg',body:body(251),sourceKind:'official-channel-thumbnail'},start+1000));assert.equal(store.add('niconico',channel,{type:'image/jpeg',body:body(251),sourceKind:'official-channel-thumbnail'},start+61000),false);store.close();
 const env={...process.env,RANKING_OFFLINE_TEST:'1',RANKING_PORT:String(port),RANKING_DATA_DIR:dir};
 server=spawn(process.execPath,[path.join(stage,'server.cjs')],{env,stdio:['ignore','pipe','pipe']});let log='';server.stderr.on('data',x=>log+=x);server.stdout.on('data',x=>log+=x);
 const home='http://127.0.0.1:'+port,read=async p=>{const r=await fetch(home+p);assert.equal(r.status,200,log);return r.json();};
 let ready=false;for(let i=0;i<40;i++){try{await read('/health');ready=true;break;}catch{await new Promise(r=>setTimeout(r,150));}}assert.ok(ready,log);
 const ch=await read('/api/thumb-history?platform=niconico&id=lv123456&start='+start+'&order=asc');assert.equal(ch.total,1);assert.equal(ch.frames[0].sourceKind,'official-channel-thumbnail');
 const q='/api/thumb-history?platform=kick&id=example&start='+start;
 assert.equal((await fetch(home+'/api/thumb-history?platform=kick&id=example')).status,404,'no live snapshot, explicit start required');
 const a=await read(q+'&order=asc'),b=await read(q+'&after='+a.newerAfter),c=await read(q+'&after='+b.newerAfter),all=[...a.frames,...b.frames,...c.frames];assert.equal(all.length,247);assert.equal(new Set(all.map(f=>f.id)).size,247);assert.deepEqual(all.map(f=>f.at),frames.map(f=>f.at));
 const latest=await read(q+'&order=desc'),older=await read(q+'&before='+latest.olderBefore);assert.equal(latest.frames.at(-1).id,all.at(-1).id);assert.equal(older.frames.at(-1).id,all[126].id);
 const image='/api/thumb-history-image?platform=kick&id=example&start='+start+'&frame='+all[0].id;
 const r=await fetch(home+image);assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'image/jpeg');assert.deepEqual(Buffer.from(await r.arrayBuffer()),body(0));
 assert.equal((await fetch(home+image.replace(String(start),String(other.startedAt)))).status,404,'must not show previous Kick session images');
 const alternate=await read('/api/thumb-history?platform=kick&id=example&start='+other.startedAt+'&order=asc');assert.equal(alternate.total,1);assert.equal(alternate.frames[0].at,other.startedAt+1000);
 assert.equal((await fetch(home+q+'&before='+start+'&after='+start)).status,400);
 console.log('Generated home HTTP runtime: ended stream without live snapshot; all 247 images chronological; separate Kick sessions; oldest image bytes preserved');
}finally{if(server&&server.exitCode===null&&server.signalCode===null){server.kill();await new Promise(resolve=>server.once('exit',resolve));}fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
