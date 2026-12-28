const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),assert=require('node:assert/strict');
const root=path.resolve(process.env.HOME100_BASE||'live-ranking-server-v0.4.7'),u=require(path.join(root,'updater.cjs'));
const raw=fs.readFileSync(process.env.HOME100_BUNDLE||'live-ranking-updates/v1.0.0.json'),m={version:'1.0.0',sha256:'bb8b878e3ae55243027dc5bb2c1584f3252f8faaab91fb1778c9042da80df9c8'};
const bundle=u.unpack(raw,m),base=JSON.parse(fs.readFileSync('live-ranking-updates/v0.5.249.json','utf8'));
assert.equal(u.validVersion('1.0.0'),true);assert.equal(u.newer('1.0.0','0.5.249'),true);assert.equal(u.newer('0.5.249','1.0.0'),false);assert.equal(u.newer('1.0.1','1.0.0'),true);assert.equal(u.newer('1.1.0','1.0.9'),true);assert.equal(u.newer('2.0.0','1.99.99'),true);
assert.equal(bundle['server.cjs'].replaceAll('hybrid-v1.0.0','hybrid-v0.5.249').replace(".replaceAll('0.4.7','1.0.0')",".replaceAll('0.4.7','0.5.240')").replace("{schema:1,version:'1.0.0',checkedAt:current.at","{schema:1,version:'0.5.240',checkedAt:current.at"),base.files['server.cjs']);
assert.equal(bundle['dashboard.html'].replace('<title>LIVE Ranking Server 1.0.0</title>','<title>LIVE Ranking Server 0.5.240</title>'),base.files['dashboard.html']);
for(const p of Object.keys(bundle))if(!['server.cjs','dashboard.html'].includes(p))assert.equal(bundle[p],base.files[p],p);
const dir=u.codeDir(root,m.version);fs.mkdirSync(dir,{recursive:true});for(const [k,s] of Object.entries(bundle))fs.writeFileSync(path.join(dir,k),s);
u.testFiles(dir);
u.activate(root,m.version);assert.equal(u.readState(root),m.version);
console.log('Formal version 1.0.0 original updater and exact feature parity PASS');
if(process.env.HOME100_BROWSER==='1'){
 (async()=>{
  const {chromium}=require('playwright');const data=fs.mkdtempSync(path.join(os.tmpdir(),'rank-version100-'));
  const port=Number(process.env.HOME100_PORT||31487),url='http://127.0.0.1:'+port;
  const env={...process.env,RANKING_PORT:String(port),RANKING_OFFLINE_TEST:'1',RANKING_DATA_DIR:data};delete env.KICK_CLIENT_ID;delete env.KICK_CLIENT_SECRET;
  const app=cp.spawn(process.execPath,[path.join(dir,'server.cjs')],{cwd:dir,env,stdio:['ignore','ignore','pipe']});
  let error='';app.stderr.on('data',d=>error+=d);
  let browser;
  try{
   let health;
   for(let n=0;n<80;n++){try{const r=await fetch(url+'/health?summary=1');health=await r.json();if(r.ok)break}catch{}await new Promise(r=>setTimeout(r,250));}
   assert.ok(health, error);assert.equal(health.mode,'hybrid-v1.0.0');
   const compact=await fetch(url+'/api/rankings/compact');assert.equal(compact.status,200);
   const compactJson=await compact.json();assert.equal(compactJson.mode,'hybrid-v1.0.0');
   const opts=process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote']}:{};
   browser=await chromium.launch({headless:true,...opts});
   const width=Number(process.env.TEST_WIDTH||1480),page=await browser.newPage({viewport:{width,height:900}});
   await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
   await page.goto(url+'/dashboard');assert.match(await page.locator('footer').innerText(),/自宅サーバー版 v1\.0\.0/);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   console.log('Formal v1.0.0 actual offline dashboard and compact browser PASS',width);
  }finally{if(browser)await browser.close();app.kill();await new Promise(r=>app.once('close',r));fs.rmSync(data,{recursive:true,force:true});}
 })().catch(e=>{console.error(e);process.exitCode=1});
}
