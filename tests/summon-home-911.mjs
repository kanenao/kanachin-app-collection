import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawn,execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';

const require=createRequire(import.meta.url);
const {patchHomeWeb902}=require('../rankings/home-web-bridge-902.cjs');
assert.throws(()=>patchHomeWeb902('no anchor'));
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'home-managed905-')),candidate=path.join(temp,'v1.4.6.json'),zip=path.join(temp,'base.zip');
const orig=globalThis.fetch;
let collector;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function request(p,method='GET'){return orig('http://127.0.0.1:19405'+p,{method,redirect:'manual',signal:AbortSignal.timeout(15000)});}
try{
 const root=path.join(temp,'live-ranking-server-v0.4.7');
 fs.writeFileSync(zip,Buffer.from(fs.readFileSync('live-ranking-updates/validation/v0.4.7.zip.b64','utf8'),'base64'));
 execFileSync(process.env.HOME_WEB_PYTHON||'python',['-m','zipfile','-e',zip,temp]);
 fs.copyFileSync('live-ranking-updates/v1.4.6.json',candidate);const cm=JSON.parse(fs.readFileSync('live-ranking-updates/home-summon-911.json'));fs.copyFileSync('live-ranking-updates/'+cm.filename,path.join(temp,cm.filename));fs.copyFileSync('live-ranking-updates/home-summon-911.json',path.join(temp,'home-summon-911.json'));
 const u=require(path.join(root,'updater.cjs')),raw=fs.readFileSync(candidate),manifest=u.manifest({schema:1,channel:'stable',version:'1.4.6',bundle:'v1.4.6.json',sha256:u.sha(raw)}),files=u.unpack(raw,manifest);
 const dir=u.codeDir(root,manifest.version);fs.mkdirSync(dir,{recursive:true});for(const [name,code] of Object.entries(files))fs.writeFileSync(path.join(dir,name),code);
 u.testFiles(dir);
 const addon=JSON.parse(fs.readFileSync(path.join(temp,'home-summon-911.json')));fs.copyFileSync(path.join(temp,addon.filename),path.join(dir,addon.filename));
 const env={...process.env,RANKING_PORT:'19405',RANKING_OFFLINE_TEST:'1',RANKING_DATA_DIR:path.join(temp,'fixture-data'),HOME_WEB_ENABLE:'1'};
 delete env.KICK_CLIENT_ID;delete env.KICK_CLIENT_SECRET;delete env.RANKING_MONITOR_PORT;
 collector=spawn(process.execPath,[path.join(dir,'server.cjs')],{cwd:dir,env,stdio:['ignore','ignore','pipe']});
 let errors='';collector.stderr.on('data',b=>errors=(errors+b).slice(-2000));
 let r;for(let i=0;i<80;i++){try{r=await request('/health?summary=1');if(r.ok)break;}catch{}await sleep(100);}
 assert.equal(r?.status,200,errors);assert.equal((await r.json()).mode,'hybrid-v1.4.6');
 r=await request('/dashboard?view=classic');assert.equal(r.status,200);assert.doesNotMatch(await r.text(),/rankPollInterval901/);
 // No manually started sidecar: dashboard lazily starts a worker with an ephemeral port.
 // Real V23 response must be served on the existing collector URL once the
 // loopback readiness marker has been observed. The first probe may still show classic.
 let html='';for(let i=0;i<55;i++){r=await request('/dashboard');html=await r.text();if(html.includes('rankPollInterval901'))break;await sleep(250);}
 assert.equal(r.status,200);assert.match(html,/rankPollInterval901/);assert.match(html,/id="incidentNotice903"/);assert.match(html,/\/_home-web\/api\/home-ranking-data/);assert.match(html,/https:\/\/kanachin-app-collection\.kanenao0224\.workers\.dev\/KANACHINTV/);
 assert.equal((await request('/api/rankings/compact')).status,200);assert.equal((await request('/health?summary=1')).status,200);
 r=await request('/api/home-archive/gift-usage?platform=nico&summon=1&period=all');assert.equal(r.status,200);const sm=await r.json();assert.equal(sm.summonSchema,1);assert.equal(sm.period,'all');r=await request('/_home-web/api/gift-usage?platform=nico&summon=1&period=all');assert.equal(r.status,200);assert.equal((await r.json()).summonSchema,1);r=await request('/rankings/nico-gift-encyclopedia?summon-ranking=1');assert.match(await r.text(),/summonPeriod911/);
 r=await request('/_home-web/api/home-ranking-data');assert.equal(r.status,200);assert.ok(Object.hasOwn(await r.json(),'frames'));
 if(process.env.HOME_WEB_BROWSER==='1'){
  const {chromium}=await import('playwright');const browser=await chromium.launch({headless:true});
  try{const page=await browser.newPage({viewport:{width:1480,height:900}});
   await page.route('**/*',route=>new URL(route.request().url()).origin==='http://127.0.0.1:19405'?route.continue():route.abort());
   const first=page.waitForResponse(res=>res.url().includes('/_home-web/api/home-ranking-data'),{timeout:15000});
   await page.goto('http://127.0.0.1:19405/dashboard');assert.equal((await first).status(),200);
   assert.equal(await page.locator('#rows').count(),1);assert.match(await page.title(),/KANACHIN/);await page.close();
  }finally{await browser.close();}
 }
 r=await request('/dashboard?view=classic');assert.equal(r.status,200);assert.doesNotMatch(await r.text(),/rankPollInterval901/);
 r=await request('/dashboard?embed=1');assert.equal(r.status,200);assert.doesNotMatch(await r.text(),/rankPollInterval901/);
 r=await request('/_home-web/api/kick-webhook');assert.notEqual(r.status,200);
 r=await request('/_home-web/api/home-ranking-data','POST');assert.notEqual(r.status,200);
 // Restart a fixture collector with the addon corrupted; the original dashboard remains available.
 collector.kill();await new Promise(resolve=>collector.once('exit',resolve));
 fs.writeFileSync(path.join(dir,addon.filename),'tampered');
 collector=spawn(process.execPath,[path.join(dir,'server.cjs')],{cwd:dir,env,stdio:['ignore','ignore','pipe']});
 for(let i=0;i<80;i++){try{r=await request('/health?summary=1');if(r.ok)break;}catch{}await sleep(100);}
 r=await request('/dashboard');assert.equal(r.status,200);assert.doesNotMatch(await r.text(),/rankPollInterval901/);
 await sleep(700);r=await request('/dashboard');assert.equal(r.status,200);assert.doesNotMatch(await r.text(),/rankPollInterval901/);
 r=await request('/dashboard?view=classic');assert.equal(r.status,200);
 assert.equal((await request('/health?summary=1')).status,200);assert.equal((await request('/api/rankings/compact')).status,200);
 console.log('PASS original updater, self-managed V23, classic/embedded fallback, corrupt addon fail-closed, collector remains available');
}finally{
 
 if(collector&&collector.exitCode===null&&collector.signalCode===null){collector.kill();await new Promise(resolve=>collector.once('exit',resolve));}
 fs.rmSync(temp,{recursive:true,force:true});
}
