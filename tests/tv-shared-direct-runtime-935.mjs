import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import net from 'node:net';import http from 'node:http';import {spawn,execFileSync} from 'node:child_process';import {createHash,createHmac} from 'node:crypto';import {DatabaseSync} from 'node:sqlite';import {createRequire} from 'node:module';const require=createRequire(import.meta.url);
const base=process.env.HOME_047_B64||'live-ranking-updates/validation/v0.4.7.zip.b64',candidate=process.argv[2]||'.fixture-direct-935/home-v1.4.12-direct-935-review.json',meta=JSON.parse(fs.readFileSync(path.join(path.dirname(candidate),'review-metadata-935.json'))),addon=path.join(path.dirname(candidate),meta.filename);
const hash=b=>createHash('sha256').update(b).digest('hex'),zip=Buffer.from(fs.readFileSync(base,'utf8').replace(/\r\n/g,'\n')),ab=fs.readFileSync(addon),candidateBytes=fs.readFileSync(candidate),bundle=JSON.parse(candidateBytes);
assert.equal(bundle.version,'1.4.12');assert.equal(hash(zip),'f356415a8e14e04d6fff57000a52c6d0ca4497bb1c2b4be7687e44b61d348535');assert.equal(hash(ab),meta.sha256);assert.equal(hash(candidateBytes),meta.bundleSha);assert.match(meta.filename,/^home-v23-1412-[a-f0-9]{16}\.br$/);assert.ok(meta.rows>=35&&meta.savedCount>=90);
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'home-direct-935-runtime-')),root=path.join(temp,'live-ranking-server-v0.4.7'),dir=path.join(root,'.updates','v'+bundle.version),state=path.join(root,'.updates','active.json'),data=path.join(temp,'data'),key='cd'.repeat(32),boardKey='ab'.repeat(32),lease='12'.repeat(32),origin='https://kanachin-app-collection.kanenao0224.workers.dev',host='kane-nao.tail7d733c.ts.net';
let child,port,logs='',ready=false,seq=0;const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function wait(f,timeout=25000){const end=Date.now()+timeout;while(Date.now()<end){try{const x=await f();if(x)return x;}catch{}await sleep(100);}throw Error('fixture timeout '+logs.slice(-1500));}
async function free(){const s=net.createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p;}
function request(url,method='GET',head={},body){return new Promise((resolve,reject)=>{const q=http.request('http://127.0.0.1:'+port+url,{method,headers:{...head,...(body?{'content-length':Buffer.byteLength(body)}:{})}},r=>{const b=[];r.on('data',c=>b.push(c));r.on('end',()=>{const text=Buffer.concat(b).toString();let j;try{j=JSON.parse(text)}catch{}resolve({status:r.statusCode,headers:r.headers,j,text});});});q.on('error',reject);q.setTimeout(10000,()=>q.destroy());q.end(body);});}
function wire(op,d,ticket,actorToken){return request('/api/tv-shared-direct-v1/'+op,'POST',{host,origin,'content-type':'application/json',...(ticket?{'x-tv-chat-ticket':ticket}:{}),...(actorToken?{'x-tv-chat-actor':actorToken}:{})},JSON.stringify(d));}
function signed(action,payload){const now=String(Date.now()),nonce=(++seq).toString(16).padStart(32,'0'),raw=JSON.stringify({action,payload}),sig=createHmac('sha256',key).update('kanachin-tv-home-chat-v1\n'+now+'\n'+nonce+'\n'+raw).digest('hex');return request('/api/internal/tv-shared-chat-v1','POST',{'content-type':'application/json','x-tv-home-time':now,'x-tv-home-nonce':nonce,'x-tv-home-signature':sig},raw);}
async function launch(fixtureRaw=false){port=await free();ready=false;logs='';const env={};for(const n of ['PATH','SYSTEMROOT','SystemRoot','COMSPEC','TEMP','TMP','TMPDIR','HOME','USERPROFILE','LANG','TZ'])if(process.env[n])env[n]=process.env[n];
 Object.assign(env,{RANKING_PORT:String(port),RANKING_OFFLINE_TEST:'0',RANKING_AUTO_UPDATE:'0',RANKING_DATA_DIR:data,HOME_WEB_ENABLE:'1',RANKING_BOARD_ENABLED:'1',RANKING_TV_CHAT_ENABLED:'1',RANKING_TV_CHAT_DIRECT_ENABLED:'1',BOARD_HOME_LINK_SECRET:boardKey,TV_CHAT_HOME_LINK_SECRET:key,RANKING_CAPABILITY_LEASE920:lease,RANKING_CAPABILITY_VERSION920:bundle.version,DIRECT_935_FIXTURE_RAW:fixtureRaw?'1':'0'});
 child=spawn(process.execPath,['--require',path.resolve('prototypes/home-direct-935/network-guard.cjs'),path.join(dir,'server.cjs')],{cwd:dir,env,stdio:['ignore','pipe','pipe','ipc']});child.stdout.on('data',x=>logs+=String(x));child.stderr.on('data',x=>logs+=String(x));child.on('message',m=>{if(m?.kind==='ranking-capability-ready-920'&&m.token===lease&&m.pid===child.pid)ready=true;});
 await wait(async()=>{const h=await request('/health?summary=1');return h.status===200&&h.j?.mode==='hybrid-v'+bundle.version&&ready;});}
const notice=kind=>child.send({kind,version:bundle.version,token:lease,pid:child.pid});
async function stop(){const c=child;child=null;if(!c||c.exitCode!==null)return;const done=new Promise(r=>c.once('exit',r));try{c.send('ranking-shutdown');}catch{}await Promise.race([done,sleep(3000)]);if(c.exitCode===null){c.kill('SIGTERM');await Promise.race([done,sleep(3000)]);}}
try{
 fs.writeFileSync(path.join(temp,'base.zip'),Buffer.from(zip.toString(),'base64'));execFileSync(process.env.HOME_WEB_PYTHON||'python',['-m','zipfile','-e',path.join(temp,'base.zip'),temp]);
 const updater=require(path.join(root,'updater.cjs')),m=updater.manifest({schema:1,channel:'stable',version:bundle.version,bundle:'v'+bundle.version+'.json',sha256:updater.sha(candidateBytes)});assert.equal(updater.codeDir(root,bundle.version),dir);fs.mkdirSync(dir,{recursive:true});for(const [n,s] of Object.entries(updater.unpack(candidateBytes,m)))fs.writeFileSync(path.join(dir,n),s);updater.testFiles(dir);fs.writeFileSync(path.join(dir,meta.filename),ab);
 fs.mkdirSync(data,{recursive:true});const marker=path.join(data,'ranking-history.fixture');fs.writeFileSync(marker,'unchanged');fs.writeFileSync(state,JSON.stringify({version:'1.4.7'}));
 const target={platform:'kick',id:'fixture'};const chatFile=path.join(data,'tv-shared-chat-v1.sqlite');
 await launch(false);
 assert.equal((await wire('session',target)).status,503);notice('ranking-capability-commit-920');await sleep(200);assert.equal((await wire('session',target)).status,503);assert.equal(fs.existsSync(chatFile),false);
 fs.writeFileSync(state,JSON.stringify({version:bundle.version}));notice('ranking-capability-commit-920');
 await wait(async()=>{const q=await signed('init',{confirm:'TV_CHAT_HOME'});return q.status===200;});
 assert.equal((await wire('session',target)).status,409);assert.equal((await signed('admin',{action:'list'})).j.rows.length,0);
 const dashboard=await wait(async()=>{const x=await request('/dashboard');return x.status===200&&x.text.includes('developmentHistory397')?x.text:null;},35000);
 assert.match(dashboard,/<b id="developmentStable397">v1\.4\.12<\/b>/);
 assert.match(dashboard,/Kickの視聴者推定に観測の進捗表示/);
 assert.match(dashboard,/許可済み映像の独自プレーヤーをニコ生選択画面に統合/);
 assert.match(dashboard,/746118c2516c5f498191d32201961208eedd8ffb/);
 console.log('PASS home addon dashboard, exact reviewed current descriptions + retained static archive/version');
 await stop();
 // Real collector and sole-writer route now tested with synthetic, fresh raw
 // rows in the network-closed test child only. No production data or server.
 await launch(true);notice('ranking-capability-commit-920');const token=await wait(async()=>{const x=await wire('session',target);return x.status===200?x.j:null;});
 const second=(await wire('session',target)).j;assert.ok(second.ticket);assert.notEqual(second.actorToken,token.actorToken);
 const reloaded=(await wire('session',target,null,token.actorToken)).j;
 assert.equal(reloaded.actorToken.split('.')[0],token.actorToken.split('.')[0]);
 assert.equal((await wire('post',{text:'isolated runtime fixture only'},token.ticket)).status,200);
 assert.equal((await wire('read',{},second.ticket)).j.rows[0].body,'isolated runtime fixture only');
 assert.equal((await signed('admin',{action:'list'})).j.rows.length,1);
 const rows=(await signed('admin',{action:'list'})).j.rows;await signed('admin',{action:'block',id:rows[0].id,confirm:'BLOCK '+rows[0].id});assert.equal((await wire('post',{text:'blocked fixture'},reloaded.ticket)).status,429);
 assert.equal((await wire('session',{platform:'event',id:'kick-walking-2026'})).status,400);
 assert.equal((await request('/api/internal/tv-shared-chat-v1','POST',{'content-type':'application/json'},'{}')).status,401);
 assert.equal((await request('/health?summary=1')).status,200);assert.equal(fs.readFileSync(marker,'utf8'),'unchanged');
 let expectedPosts=1;
 if(process.env.DIRECT_BROWSER==='1'){
  const {chromium}=await import('playwright'),{watchStandaloneHtml721}=await import('../rankings/watch-721.mjs');
  const html=watchStandaloneHtml721(fs.readFileSync('rankings/v23.html','utf8'),'direct'),client=fs.readFileSync('assets/tv-shared-chat-916.js','utf8'),pageUrl=origin+'/KANACHINTV/creator/kick/fixture';
  const browser=await chromium.launch({headless:true});const contexts=await Promise.all([1480,390,320].map(width=>browser.newContext({viewport:{width,height:900}})));
  const errors=[],requests=[];
  try{
   const pages=await Promise.all(contexts.map(c=>c.newPage()));
   for(const p of pages){
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{if(window!==window.top)return;localStorage.setItem('kanachin-tv-private-comments-v1',JSON.stringify({v:1,rooms:[{key:'fixed-creator|kick|fixture',uid:'12345',rows:[{at:Date.now(),type:'own',nick:'private',body:'PRIVATE FEED fixture'}]}]}));});
    await p.route('**/*',async rr=>{
     const req=rr.request(),u=new URL(req.url());
     if(u.href===pageUrl)return rr.fulfill({contentType:'text/html',body:html});
     if(u.origin===origin&&u.pathname==='/assets/tv-shared-chat-916.js')return rr.fulfill({contentType:'application/javascript',body:client});
     if(u.origin===origin&&u.pathname==='/api/watch-creator-live')return rr.fulfill({json:{p:'kick',id:'fixture',uid:'12345',name:'fixture creator',source:'Kick公式公開チャンネル',status:'live',checkedAt:Date.now(),rows:[{id:'fixture',kickOfficialId:'12345',name:'fixture creator',title:'fixture program',startedAt:new Date(Date.now()-600000).toISOString(),live:true}]}});
     if(u.origin===origin&&u.pathname.startsWith('/api/tv-shared-chat/'))throw Error('unexpected Worker chat request');
     if(u.origin==='https://'+host&&u.pathname.startsWith('/api/tv-shared-direct-v1/')){
      const headers=await req.allHeaders(),body=req.postData();
      assert.ok(!(body||'').includes('PRIVATE FEED'));assert.equal(headers.origin,origin);assert.equal(headers.cookie,undefined);
      requests.push({method:req.method(),op:u.pathname.split('/').at(-1)});
      const answer=await request(u.pathname,req.method(),{host,origin,...(headers['content-type']?{'content-type':headers['content-type']}:{}),...(headers['x-tv-chat-ticket']?{'x-tv-chat-ticket':headers['x-tv-chat-ticket']}:{}),...(headers['x-tv-chat-actor']?{'x-tv-chat-actor':headers['x-tv-chat-actor']}:{}),...(headers['access-control-request-method']?{'access-control-request-method':headers['access-control-request-method']}:{}),...(headers['access-control-request-headers']?{'access-control-request-headers':headers['access-control-request-headers']}:{})},body||undefined);
      const respHeaders=Object.fromEntries(Object.entries(answer.headers).filter(([k])=>k==='content-type'||k.startsWith('access-control-')||['cache-control','retry-after','vary'].includes(k)));return rr.fulfill({status:answer.status,headers:respHeaders,body:answer.text});
     }
     if(u.origin!==origin||req.resourceType()==='media'||req.resourceType()==='image')return rr.abort();
     return rr.fulfill({status:503,contentType:'application/json',body:'{}'});
    });
    await p.goto(pageUrl);await p.locator('#tvSharedStatus763').filter({hasText:'接続中'}).waitFor({timeout:20000});
    assert.equal(await p.locator('#tvSharedChat763').getByText('PRIVATE FEED fixture').count(),0);
   }
   const signedActor=await pages[0].evaluate(()=>localStorage.getItem('kanachin.tv.shared.direct.actor.v1'));assert.ok(signedActor);
   assert.notEqual(signedActor,await pages[1].evaluate(()=>localStorage.getItem('kanachin.tv.shared.direct.actor.v1')));
   await pages[0].locator('#tvSharedChat763 input').fill('browser isolated shared fixture');await pages[0].locator('#tvSharedChat763 button[type=submit]').click();
   for(const p of pages)await p.locator('#tvSharedChat763').getByText('browser isolated shared fixture').waitFor({timeout:30000});
   await pages[0].reload();await pages[0].locator('#tvSharedStatus763').filter({hasText:'接続中'}).waitFor({timeout:20000});
   assert.equal((await pages[0].evaluate(()=>localStorage.getItem('kanachin.tv.shared.direct.actor.v1'))).split('.')[0],signedActor.split('.')[0]);
   for(const p of pages){assert.equal(await p.locator('#tvSharedChat763').count(),1);const size=await p.evaluate(()=>({body:document.documentElement.scrollWidth,width:innerWidth}));assert.ok(size.body<=size.width+2,JSON.stringify(size));}
   assert.equal(errors.length,0,errors.join(' / '));assert.ok(requests.some(x=>x.op==='post'));expectedPosts++;
   console.log('PASS actual standalone watch page PC 1480 and mobile 390/320, direct CORS with shared SQLite, explicit post, actor reload, no private upload/Worker chat.');
  }finally{await Promise.all(contexts.map(c=>c.close()));await browser.close();}
 }
 notice('ranking-capability-revoke-920');await wait(async()=>(await wire('read',{},second.ticket)).status===503);await stop();
 const db=new DatabaseSync(chatFile,{readOnly:true});try{assert.equal(db.prepare('SELECT COUNT(*) AS n FROM tv_chat_messages770').get().n,expectedPosts);}finally{db.close();}
 console.log('PASS actual stable-derived runtime, signed existing writer, gate before/after commit and revoke, fresh raw proof, no source proof denial, cross-browser room/actor continuity/moderation, health unchanged.');
}finally{await stop();fs.rmSync(temp,{recursive:true,force:true});}
