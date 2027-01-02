import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import net from 'node:net';import {spawn,execFileSync} from 'node:child_process';import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';import {DatabaseSync} from 'node:sqlite';
const require=createRequire(import.meta.url),fixture=path.resolve(process.argv[2]||'.'),inp=path.join(fixture,'inputs'),out=path.join(fixture,'out'),web=path.join(fixture,'web'),temp=fs.mkdtempSync(path.join(os.tmpdir(),'home-combined-1411-test-')),data=path.join(temp,'data');
const root=path.join(temp,'live-ranking-server-v0.4.7'),state=path.join(root,'.updates','active.json'),version='1.4.11',boardKey='ab'.repeat(32),chatKey='cd'.repeat(32),webChatKey='ef'.repeat(32),origin='https://fixture.test',homeOrigin='https://home.fixture.test';
const manifest=JSON.parse(fs.readFileSync(path.join(out,'fixture-manifest.json'),'utf8')),raw=fs.readFileSync(path.join(out,'v1.4.11-isolated.json'));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let activeChild=null,activePort=0,activeToken='',logs='';
const request=(p,method='GET',headers={},body)=>fetch('http://127.0.0.1:'+activePort+p,{method,headers,...(body!==undefined?{body}:{}),redirect:'manual',signal:AbortSignal.timeout(15000)});
async function freePort(){const x=net.createServer();await new Promise(r=>x.listen(0,'127.0.0.1',r));const n=x.address().port;await new Promise(r=>x.close(r));return n;}
function active(v){fs.writeFileSync(state,JSON.stringify({version:v}));}
async function wait(fn,ms=25000){const until=Date.now()+ms;let error;while(Date.now()<until){try{const result=await fn();if(result)return result;}catch(e){error=e;}await sleep(100);}throw Error('fixture wait timed out: '+(error?.message||'condition')+' cause '+String(error?.cause?.message||'')+' child '+String(activeChild?.exitCode)+'/'+String(activeChild?.signalCode)+'\n'+logs.slice(-1800));}
async function launch(dir,offline=false){
 activePort=await freePort();activeToken=(offline?'12':'34').repeat(32);logs='';
 // Never inherit a developer/user credential or an authenticated service setting.
 const env={};for(const k of ['PATH','SYSTEMROOT','SystemRoot','COMSPEC','TEMP','TMP','TMPDIR','HOME','USERPROFILE','LANG','TZ'])if(process.env[k])env[k]=process.env[k];
 Object.assign(env,{RANKING_PORT:String(activePort),RANKING_OFFLINE_TEST:offline?'1':'0',RANKING_AUTO_UPDATE:'0',RANKING_DATA_DIR:data,HOME_WEB_ENABLE:'1',RANKING_BOARD_ENABLED:'1',RANKING_TV_CHAT_ENABLED:'1',RANKING_BOARD_ACTIVE_CATEGORIES_ENABLED:'1',RANKING_BOARD_AUTO_PUBLISH_NEW_THREADS:'1',BOARD_HOME_LINK_SECRET:boardKey,TV_CHAT_HOME_LINK_SECRET:chatKey,RANKING_CAPABILITY_LEASE920:activeToken,RANKING_CAPABILITY_VERSION920:version});
 const child=spawn(process.execPath,['--require',path.join(fixture,'network-guard.cjs'),path.join(dir,'server.cjs')],{cwd:dir,env,stdio:['ignore','pipe','pipe','ipc']});activeChild=child;
 child.stdout.on('data',x=>logs+=String(x));child.stderr.on('data',x=>logs+=String(x));child.on('exit',(code,signal)=>{logs+='\nchild exit '+code+' '+signal;});
 let ready=false;child.on('message',msg=>{if(msg?.kind==='ranking-capability-ready-920'&&msg.version===version&&msg.pid===child.pid&&msg.token===activeToken)ready=true;});
 await wait(async()=>{const r=await request('/health?summary=1');const j=await r.json();if(!r.ok||j.mode!=='hybrid-v'+version)throw Error('health status '+r.status+' mode '+j.mode);return true});
 if(!offline)await wait(()=>ready);
 return child;
}
function signal(kind,child=activeChild,token=activeToken){child.send({kind,version,token,pid:child.pid});}
async function stop(){const p=activeChild;if(!p)return;activeChild=null;if(p.exitCode===null&&p.signalCode===null){const done=new Promise(r=>p.once('exit',r));try{p.send('ranking-shutdown');}catch{}await Promise.race([done,sleep(3000)]);if(p.exitCode===null&&p.signalCode===null){p.kill('SIGTERM');await Promise.race([done,sleep(3000)]);}}}
const noBoard=()=>request('/api/internal/board-v1','POST',{'content-type':'application/json'},'{}'),noChat=()=>request('/api/internal/tv-shared-chat-v1','POST',{'content-type':'application/json'},'{}');
try{
 fs.writeFileSync(path.join(temp,'base.zip'),Buffer.from(fs.readFileSync(path.join(inp,'v0.4.7.zip.b64'),'utf8'),'base64'));
 execFileSync(process.env.HOME_WEB_PYTHON||'python',['-m','zipfile','-e',path.join(temp,'base.zip'),temp]);
 const u=require(path.join(root,'updater.cjs')),m=u.manifest({schema:1,channel:'stable',version,bundle:'v'+version+'.json',sha256:u.sha(raw)}),dir=u.codeDir(root,version);
 fs.mkdirSync(dir,{recursive:true});for(const [name,code] of Object.entries(u.unpack(raw,m)))fs.writeFileSync(path.join(dir,name),code);
 u.testFiles(dir);fs.copyFileSync(path.join(out,manifest.filename),path.join(dir,manifest.filename));
 fs.mkdirSync(data,{recursive:true});fs.writeFileSync(path.join(data,'legacy-history.fixture'),'untouched fixture only');
 const original=require(path.join(out,'modules','board-original.cjs')),boardFile=path.join(data,'board-v1.sqlite');
 let old=original.createBoard600({filename:boardFile});const actor='00'.repeat(32),bucket='11'.repeat(32);
 assert.equal(old.handle('new',{category:'talk',title:'old pending',body:'old pending body',actor,bucket}).state,'pending');old.close();
 let db=new DatabaseSync(boardFile),now=Date.now();const archival=Number(db.prepare("INSERT INTO board_threads(category,title,created,updated,state,last_num) VALUES('nico','old archival',?,?, 'public',1)").run(now,now).lastInsertRowid);db.prepare("INSERT INTO board_posts(thread_id,num,name,body,created,state) VALUES(?,1,'名無しさん','old archival body',?,'public')").run(archival,now);db.close();
 const archiveFile=path.join(data,'ranking-public-archive-v1.sqlite'),archiveKey='creator-gift-detail-304:u9:gift:lv12345:'+'a'.repeat(24),receipt={key:'lv12345:'+'a'.repeat(24),programId:'lv12345',program:'fixture only',name:'召喚獣',kind:'gift',points:50000,at:now-10000,creator:'u9',thumbnail:'https://ir.cdn.nimg.jp/res/nage/thumbnail/bahamut.png'};
 db=new DatabaseSync(archiveFile);db.exec('CREATE TABLE archive_records(k TEXT PRIMARY KEY,v TEXT NOT NULL)');db.prepare('INSERT INTO archive_records VALUES(?,?)').run(archiveKey,JSON.stringify(receipt));db.close();
 const chatFile=path.join(data,'tv-shared-chat-v1.sqlite');
 function oldBoardIntact(){const d=new DatabaseSync(boardFile,{readOnly:true});try{assert.equal(d.prepare("SELECT state FROM board_posts WHERE body='old pending body'").get().state,'pending');assert.equal(d.prepare("SELECT state FROM board_posts WHERE body='old archival body'").get().state,'public');}finally{d.close();}}
 function receiptIntact(){const d=new DatabaseSync(archiveFile,{readOnly:true});try{assert.deepEqual(JSON.parse(d.prepare('SELECT v FROM archive_records WHERE k=?').get(archiveKey).v),receipt);}finally{d.close();}}
 active('1.4.7');await launch(dir,true);
 const rootJson=await request('/','GET',{accept:'text/html'});assert.equal(rootJson.status,200);assert.match(rootJson.headers.get('content-type')||'',/^application\/json/);const rootData=await rootJson.json();assert.equal(rootData.mode,'hybrid-v'+version);assert.equal(rootData.server,'LIVE Ranking Server');assert.equal(typeof rootData.niconico,'number');assert.equal(typeof rootData.kick,'number');
 const portalResponse=await request('/home');assert.equal(portalResponse.status,200);assert.match(portalResponse.headers.get('content-type')||'',/^text\/html/);assert.match(portalResponse.headers.get('content-security-policy')||'',/default-src 'none'/);const portalMarkup=await portalResponse.text();assert.match(portalMarkup,/自宅サーバー版トップページ/);assert.match(portalMarkup,/href="\/dashboard"/);assert.match(portalMarkup,/href="https:\/\/kanachin-app-collection\.kanenao0224\.workers\.dev\/KANACHINTV"/);assert.match(portalMarkup,/href="https:\/\/kanachin-app-collection\.kanenao0224\.workers\.dev\/rankings\/board"/);assert.doesNotMatch(portalMarkup,/<(?:script|iframe|form)\b|\/rankings\/admin/i);const portalHead=await request('/home','HEAD');assert.equal(portalHead.status,200);assert.equal(await portalHead.text(),'');const portalPost=await request('/home','POST',{'content-type':'application/json'},'{}');assert.equal(portalPost.status,405);assert.equal(portalPost.headers.get('allow'),'GET, HEAD');console.log('Home /home static portal available without sidecar, GET/HEAD only, root JSON contract retained even browser Accept PASS');assert.equal((await noBoard()).status,503);assert.equal((await noChat()).status,503);assert.equal(fs.existsSync(chatFile),false);await stop();oldBoardIntact();receiptIntact();
 // Candidate can bind and report healthy, but a trial or early commit signal
 // without an active pointer cannot receive a writer lease. Simulate rollback.
 await launch(dir);assert.equal((await noBoard()).status,503);assert.equal((await noChat()).status,503);
 signal('ranking-capability-commit-920');await sleep(150);assert.equal((await noBoard()).status,503);assert.equal((await noChat()).status,503);assert.equal(fs.existsSync(chatFile),false);await stop();
 assert.equal(JSON.parse(fs.readFileSync(state)).version,'1.4.7');oldBoardIntact();receiptIntact();
 await launch(dir);signal('ranking-capability-commit-920',activeChild,'ff'.repeat(32));await sleep(150);assert.equal((await noChat()).status,503);
 active(version);signal('ranking-capability-commit-920');
 const {boardDeployment643}=await import(pathToFileURL(path.join(web,'rankings/board-deployment-643.mjs')).href);
 const {sharedChatHomeRequest770}=await import(pathToFileURL(path.join(web,'rankings/tv-shared-chat-home-edge-770.mjs')).href);
 const boardHtml=fs.readFileSync(path.join(web,'rankings/board-600.html'),'utf8');
 const options={env:{BOARD_ENABLED:'1',BOARD_HOME_LINK_SECRET:boardKey},html:boardHtml,homeOrigin,adminReady:true,adminAuthorized:()=>true,fetcher:(u,o)=>{const x=new URL(u);assert.equal(x.origin,homeOrigin);assert.equal(x.pathname,'/api/internal/board-v1');return fetch('http://127.0.0.1:'+activePort+x.pathname,o);}};
 const board=(p,o={})=>boardDeployment643(new Request(origin+p,o),options);
 const capabilities=await wait(async()=>{const r=await board('/api/board/health');if(!r.ok)return null;return r.json();});
 assert.equal(capabilities.activeCategoryPosting,true);assert.equal(capabilities.categoryRoutingVerified,true);assert.equal(capabilities.autoPublishNewThreads,true);assert.equal(capabilities.perThread,1000);
 async function posting(pathname,body,num){
  const s=await board('/api/board/session');assert.equal(s.status,200);const cookie=s.headers.get('set-cookie').split(';')[0],csrf=(await s.json()).csrf;
  return board(pathname,{method:'POST',headers:{'content-type':'application/json',origin,'sec-fetch-site':'same-origin','cf-connecting-ip':'203.0.113.'+num,cookie,'x-board-csrf':csrf},body:JSON.stringify(body)});
 }
 for(const [i,category] of ['nico','kick','site','talk'].entries()){
  const r=await posting('/api/board/new',{category,title:'fixture category '+category,body:'fixture new '+category},10+i);assert.equal(r.status,200,await r.clone().text());const obj=await r.json();assert.equal(obj.state,'public');assert.ok(obj.threadId);
  const replied=await posting('/api/board/reply',{id:obj.threadId,body:'fixture reply '+category},20+i);assert.equal(replied.status,200,await replied.clone().text());assert.equal((await replied.json()).state,'pending');
  const thread=await (await board('/api/board/thread?id='+obj.threadId)).json();assert.equal(thread.thread.category,category);assert.equal(thread.posts.length,1);assert.equal(thread.posts[0].body,'fixture new '+category);
 }
 const oldThread=await (await board('/api/board/thread?id='+archival)).json();assert.equal(oldThread.thread.locked,true);assert.equal(oldThread.posts[0].body,'old archival body');
 oldBoardIntact();receiptIntact();assert.equal(fs.readFileSync(path.join(data,'legacy-history.fixture'),'utf8'),'untouched fixture only');
 const deps={env:{TV_SHARED_CHAT_ENABLED:'1',TV_CHAT_SECRET:webChatKey,TV_CHAT_HOME_LINK_SECRET:chatKey},adminReady:true,homeOrigin,fetcher:(u,o)=>{const x=new URL(u);assert.equal(x.origin,homeOrigin);assert.equal(x.pathname,'/api/internal/tv-shared-chat-v1');return fetch('http://127.0.0.1:'+activePort+x.pathname,o);},readProof:(_,t)=>({p:t.p,id:t.id,checkedAt:Date.now(),source:'Kick公式公開チャンネル',status:'offline',uid:'12',partial:false,rows:[]})};
 const shared=(req,admin=false)=>sharedChatHomeRequest770(req,{...deps,adminAuthorized:()=>admin},Date.now());
 const pausedRequest=()=>new Request(origin+'/api/tv-shared-chat/session',{method:'POST',headers:{origin,'sec-fetch-site':'same-origin','content-type':'application/json'},body:JSON.stringify({platform:'kick',id:'sample'})});const paused=await shared(pausedRequest());assert.equal(paused.status,503);assert.equal((await paused.json()).status,'paused');
 const until=()=>String(Math.min(Date.now()+1800000,(Math.floor(Date.now()/86400000)+1)*86400000));deps.env.TV_SHARED_CHAT_BUDGET_UNTIL=until();
 assert.equal(fs.existsSync(chatFile),false);
 const admin=new Request(origin+'/api/tv-shared-chat/admin',{method:'POST',headers:{origin,'sec-fetch-site':'same-origin','content-type':'application/json','x-tv-chat-admin':'1'},body:JSON.stringify({action:'init',confirm:'TV_CHAT_HOME'})});
 assert.equal((await shared(admin,true)).status,200);assert.ok(fs.existsSync(chatFile));
 let dashboard=await wait(async()=>{const r=await request('/dashboard');const h=await r.text();return r.ok&&h.includes('rankPollInterval901')?h:null;},35000);
 assert.match(dashboard,/https:\/\/kanachin-app-collection\.kanenao0224\.workers\.dev\/KANACHINTV/);assert.match(dashboard,/https:\/\/kanachin-app-collection\.kanenao0224\.workers\.dev\/rankings\/board/);
 assert.equal((dashboard.match(/id="kanachinCopyright916"/g)||[]).length,1);
 assert.match(dashboard,/href="\/home" id="topPage308"/);assert.doesNotMatch(dashboard,/href="\/" id="topPage308"/);
 const currentRoster=JSON.parse(dashboard.match(/const familiaRoster406=Object.freeze\((\{[^\n]+\})\);/)[1]);assert.deepEqual(Object.keys(currentRoster).sort(),['119219698','123514112','142531139','38207525','5426098','36591468','2214833','115929197','98454847','2633145','119467866','141891120'].sort());assert.match(dashboard,/公式メンバー掲載・現アカウントID確認 2027\/01\/02/);console.log('Actual isolated PC /dashboard current official 12-member roster PASS');
 const summon=await request('/rankings/nico-gift-encyclopedia?summon-ranking=1');assert.equal(summon.status,200);const html=await summon.text();assert.match(html,/summonOfficialLink913/);assert.match(html,/summonAuto914/);assert.equal((html.match(/id="(?:kanachinCopyright916|rankingCopyright915)"/g)||[]).length,1);
 const saved=await request('/_home-web/api/gift-usage?platform=nico&summon=1&period=all');assert.equal(saved.status,200);const observed=await saved.json();assert.equal(observed.summonSchema,1);assert.ok(observed.gifts.some(g=>g.name==='召喚獣'&&g.points===50000));
 assert.notEqual((await request('/_home-web/api/tv-shared-chat/post','POST',{'content-type':'application/json'},'{}')).status,200);
 assert.notEqual((await request('/_home-web/api/board/new','POST',{'content-type':'application/json'},'{}')).status,200);
 console.log('Actual collector HTTP + synthetic lease: uncommitted/early/wrong token fail-closed, trial rollback, committed board categories/new auto-public, replies pending, legacy board/ranking receipt intact, explicit chat init, dashboard links and frozen V23 PASS');
 if(process.env.COMBINED_BROWSER==='1'){
  const {chromium}=await import('playwright'),{build}=await import('esbuild'),bundle=await build({entryPoints:[path.join(web,'rankings/watch-721.mjs')],bundle:true,keepNames:true,format:'esm',platform:'browser',write:false});
  const mod=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));const stoppedHtml=mod.watchStandaloneHtml721(fs.readFileSync(path.join(web,'rankings/v23.html'),'utf8'),'paused');assert.match(stoppedHtml,/共有コメントは通信量保護のため一時停止中/);assert.doesNotMatch(stoppedHtml,/<script src="\/assets\/tv-shared-chat-916.js"/);const autoHtml=mod.watchStandaloneHtml721(fs.readFileSync(path.join(web,'rankings/v23.html'),'utf8'),'auto'),autoScript=fs.readFileSync(path.join(web,'assets/tv-shared-chat-916.js'),'utf8');
  for(const width of [1480,390,320]){
   const browserA=await chromium.launch({headless:true,...(process.env.COMBINED_CHROMIUM?{executablePath:process.env.COMBINED_CHROMIUM}: {})}),browserB=await chromium.launch({headless:true,...(process.env.COMBINED_CHROMIUM?{executablePath:process.env.COMBINED_CHROMIUM}: {})}),a=await browserA.newPage({viewport:{width,height:900}}),b=await browserB.newPage({viewport:{width,height:900}}),traffic=[],sessions=[],errors=[],panel=p=>p.locator('#tvSharedChat763');
   try{
    // Actual isolated HTTP entry point, not a remapped fixture domain:
    const local='http://127.0.0.1:'+activePort,portalPage=await browserA.newPage({viewport:{width,height:900}});
    try{await portalPage.route('**/*',r=>new URL(r.request().url()).origin===local?r.continue():r.abort());await portalPage.goto(local+'/dashboard',{waitUntil:'domcontentloaded'});const top=portalPage.locator('#topPage308');assert.equal(await top.getAttribute('href'),'/home');await top.click();await portalPage.waitForURL(local+'/home');assert.match(await portalPage.title(),/自宅版トップ/);assert.equal(await portalPage.getByRole('link',{name:/KANACHINTV/}).getAttribute('href'),'https://kanachin-app-collection.kanenao0224.workers.dev/KANACHINTV');assert.equal(await portalPage.getByRole('link',{name:/かなちん掲示板/}).getAttribute('href'),'https://kanachin-app-collection.kanenao0224.workers.dev/rankings/board');await portalPage.getByRole('link',{name:/新ランキングへ/}).click();await portalPage.waitForURL(local+'/dashboard');assert.equal(await portalPage.locator('#topPage308').getAttribute('href'),'/home');console.log('Actual same-domain /dashboard -> /home -> /dashboard plus explicit TV/board links PASS',width);}finally{await portalPage.close();}
    for(const [p,ip,privateSeed] of [[a,'192.0.2.1',true],[b,'192.0.2.2',false]]){
     p.on('pageerror',e=>errors.push(e.message));await p.clock.install({time:new Date()});
     if(privateSeed)await p.addInitScript(()=>localStorage.setItem('kanachin-tv-private-comments-v1',JSON.stringify({v:1,rooms:[{key:'fixed-creator|kick|sample',uid:'12',rows:[{at:Date.now(),type:'own',nick:'private',body:'PRIVATE fixture'}]}]})));
     await p.route('**/*',async route=>{
      const req=route.request(),u=new URL(req.url());if(u.origin===origin&&u.pathname==='/KANACHINTV/creator/kick/sample')return route.fulfill({contentType:'text/html',body:autoHtml});if(u.origin===origin&&u.pathname==='/assets/tv-shared-chat-916.js')return route.fulfill({contentType:'application/javascript',body:autoScript});
      if(u.origin===origin&&u.pathname.startsWith('/api/tv-shared-chat/')){const headers={...await req.allHeaders(),'cf-connecting-ip':ip};if(req.method()==='POST'&&!headers.origin)headers.origin=origin;if(!headers['sec-fetch-site'])headers['sec-fetch-site']='same-origin';if(!headers.cookie){const cookies=await p.context().cookies(req.url());if(cookies.length)headers.cookie=cookies.map(c=>c.name+'='+c.value).join('; ');}const body=req.postData();traffic.push(body||'');assert.ok(!(body||'').includes('PRIVATE fixture'));const rr=new Request(req.url(),{method:req.method(),headers,...(req.method()==='POST'?{body}: {})});const res=await shared(rr,false);if(u.pathname.endsWith('/session')&&res.ok){const d=await res.json();const first=!sessions.some(x=>x.ip===ip);sessions.push({ip,renew:!!headers['x-tv-chat-ticket']});if(first)d.expiresAt=Date.now()+45000;return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:JSON.stringify(d)});}return route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:await res.text()});}
      if(u.origin===origin&&u.pathname==='/api/watch-creator-live')return route.fulfill({json:await deps.readProof(origin,{p:'kick',id:'sample'})});
      if(u.origin===origin&&u.pathname==='/api/creator-official-history')return route.fulfill({json:{status:'ok',source:'ニコニコ公式公開番組履歴',checkedAt:Date.now(),hasNext:false,rows:[]}});
      if(req.resourceType()==='media')throw Error('unexpected fixture media');if(u.origin!==origin||req.resourceType()==='image')return route.abort();return route.fulfill({status:503,contentType:'application/json',body:'{}'});
     });
     await p.goto(origin+'/KANACHINTV/creator/kick/sample');await p.locator('#creatorStage754[data-state=offline]').waitFor();await p.locator('#tvSharedStatus763').filter({hasText:'接続中'}).waitFor();
     assert.equal(await panel(p).getByText('PRIVATE fixture').count(),0);
    }
    assert.notEqual((await a.context().cookies()).find(c=>c.name==='__Host-kanachin_tv_chat')?.value,(await b.context().cookies()).find(c=>c.name==='__Host-kanachin_tv_chat')?.value);
    const msg='PUBLIC INTEGRATED '+width;await panel(a).getByLabel('共有するコメント本文').fill(msg);await panel(a).getByRole('button',{name:'公開投稿'}).click();await panel(a).getByText(msg,{exact:true}).waitFor();await b.clock.fastForward(16000);await panel(b).getByText(msg,{exact:true}).waitFor();
    // Fixture-only shortened displayed expiry, actual signed home core never changes clock. #924 separately tests >30 min.
    await a.clock.fastForward(32000);await b.clock.fastForward(32000);
    for(let wait=0;sessions.filter(x=>x.renew).length<2&&wait<100;wait++)await new Promise(r=>setTimeout(r,50));
    assert.ok(sessions.filter(x=>x.renew).some(x=>x.ip==='192.0.2.1'));assert.ok(sessions.filter(x=>x.renew).some(x=>x.ip==='192.0.2.2'));
    for(const p of [a,b]){await p.locator('#tvSharedStatus763').filter({hasText:'接続中'}).waitFor();await panel(p).getByText(msg,{exact:true}).waitFor();}
    assert.ok(traffic.length>0);assert.ok(traffic.every(x=>!x.includes('PRIVATE fixture')));assert.equal(await panel(b).getByText('PRIVATE fixture').count(),0);assert.deepEqual(errors,[]);
    console.log('Two independent browsers on actual isolated core fixed creator room, auto receipt, signed renewal (short fixture expiry), explicit public post only, private retained locally PASS',width);
   }finally{await browserA.close();await browserB.close();}
  }
 }
 signal('ranking-capability-revoke-920');await wait(async()=>{const b=await noBoard(),c=await noChat();return b.status===503&&c.status===503});await stop();oldBoardIntact();receiptIntact();
 old=original.createBoard600({filename:boardFile});assert.equal(old.handle('thread',{id:archival}).posts[0].body,'old archival body');old.close();
 console.log('Signed writer revoke/drain and legacy reopen without lost archive PASS; no production changes');
}finally{await stop();fs.rmSync(temp,{recursive:true,force:true});}
