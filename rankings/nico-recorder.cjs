'use strict';
// Runs in a separate process on the machine with the archive database.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto');
const {DatabaseSync}=require('node:sqlite'),{spawn,execFile}=require('node:child_process');
const exec=require('node:util').promisify(execFile);
const {pipeline}=require('node:stream');
const valid=id=>typeof id==='string'&&/^lv\d{5,15}$/.test(id);
const hash=t=>crypto.createHash('sha256').update(t).digest('hex');
const GiB=1024**3;
const os=require('node:os');
// The upstream archive checks at most 80 pages of 70 programs.
const catalogLimit=80*70;
function freeStarts(){
 // Allow for unmeasured start-up peaks of the Streamlink / FFmpeg pairs.
 const spare=os.freemem()-Math.max(1.5*GiB,os.totalmem()*0.1);
 return Math.max(0,Math.floor(spare/(160*1024**2)));
}
const defaults={enabled:false,targets:'all',limit:3,reserve:20,quality:'worst'};
function config(raw){
 if(raw?.enabled===false)return {...defaults};
 const ids=typeof raw?.targets==='string'?raw.targets.trim().split(/[,\s]+/):[];
 if(raw?.enabled!==true||raw.authorized!==true||!ids.length||ids.length>2000||
    !(ids.length===1&&ids[0]==='all'||ids.every(id=>valid(id)||/^(?:user:|ch)[1-9]\d{0,14}$/.test(id)))||
    !Number.isInteger(raw.limit)||raw.limit<1||raw.limit>catalogLimit||
    !Number.isInteger(raw.reserve)||raw.reserve<5||raw.reserve>100000||
    !['worst','best'].includes(raw.quality))throw Error('設定を確認してください');
 return {enabled:true,authorized:true,targets:[...new Set(ids)].join(','),limit:raw.limit,reserve:raw.reserve,quality:raw.quality};
}
function allowed(r,c){
 if(!c.enabled||!valid(r.id)||!Number.isSafeInteger(r.start)||r.start<=0)return false;
 if(c.targets==='all')return true;
 const ids=c.targets.split(',');
 if(ids.includes(r.id))return true;
 if(!r.profileId)return false;
 if(['community','user'].includes(r.profileKind))return ids.includes('user:'+r.profileId);
 return r.profileKind==='channel'&&ids.includes('ch'+String(r.profileId).replace(/^ch/,''));
}
function publicLive(html,row,comments){
 if(!valid(row.id)||!comments.watch497(html,row.id,row.start))return false;
 try{
  const raw=html.match(/<script\b[^>]*\bid=["']embedded-data["'][^>]*\bdata-props=["']([^"']+)["']/i)[1];
  const d=JSON.parse(raw.replace(/&quot;|&#34;/g,'"').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&#39;|&apos;/g,"'"));
  const p=d.program,w=d.programWatch.condition;
  return ![p.isPaid,p.isPayProgram,p.isMemberOnly,p.isFollowerOnly,p.isPrivate,p.isPasswordProtected,
    p.isPremiumOnly,p.isChannelMemberOnly,p.isTicketRequired,w.needLogin,w.needTicket,w.needPassword,w.needJoin,w.needPremium].some(Boolean)&&
    !p.isEncrypted&&!p.isDRM&&w.canWatch!==false&&w.isWatchable!==false;
 }catch{return false;}
}
const runOptions={windowsHide:true,timeout:10000,maxBuffer:262144};
async function toolsReady(){
 const missing=[];
 for(const [cmd,args] of [['streamlink',['--no-config','--no-plugin-cache','--no-plugin-sideloading','--version']],['ffmpeg',['-version']],['ffprobe',['-version']]]){
  try{await exec(cmd,args,runOptions);}catch{missing.push(cmd);}
 }
 return missing;
}
function archiveDirectory(dir){
 const dest=path.join(dir,'nico-local-recording-archive');
 fs.mkdirSync(dest,{recursive:true,mode:0o700});
 if(!fs.lstatSync(dest).isDirectory()||path.resolve(fs.realpathSync(dest))!==dest)throw Error('保存先を確認してください');
 return dest;
}
function freeSpace(dir){const disk=fs.statfsSync(dir);return Math.floor(disk.bavail*disk.bsize/GiB);}
const random=()=>crypto.randomBytes(12).toString('hex');
function indexDB(dir){
 const d=new DatabaseSync(path.join(dir,'nico-local-recording-index-v1.sqlite'));
 d.exec("PRAGMA busy_timeout=2000;PRAGMA journal_mode=WAL;"+
 "CREATE TABLE IF NOT EXISTS recordings(key TEXT PRIMARY KEY,program TEXT NOT NULL,filename TEXT NOT NULL,bytes INTEGER NOT NULL,importedAt INTEGER NOT NULL);"+
 "CREATE INDEX IF NOT EXISTS recordings_program498 ON recordings(program);"+
 "CREATE TABLE IF NOT EXISTS capture_clips(key TEXT PRIMARY KEY,start INTEGER NOT NULL,at INTEGER NOT NULL,ms INTEGER NOT NULL);"+
 "CREATE TABLE IF NOT EXISTS capture_preferences(id INTEGER PRIMARY KEY,settings TEXT NOT NULL);"+
 "CREATE TABLE IF NOT EXISTS capture_attempts(id TEXT PRIMARY KEY,start INTEGER NOT NULL,last INTEGER NOT NULL,retry INTEGER NOT NULL,reason TEXT NOT NULL);");
 return d;
}
async function indexClip(d,dest,filename,row,at){
 if(!/^lv\d{5,15}_[0-9a-f]{24}_\d{6}\.mp4$/.test(filename)||!filename.startsWith(row.id+'_'))throw Error('invalid name');
 const file=path.join(dest,filename),st=fs.lstatSync(file);
 if(!st.isFile()||!st.size||st.nlink!==1)throw Error('invalid clip');
 const {stdout}=await exec('ffprobe',['-v','error','-protocol_whitelist','file','-show_entries','stream=codec_type:format=duration','-of','json',file],runOptions);
 const info=JSON.parse(stdout),ms=Math.round(Number(info.format?.duration)*1000);
 if(!info.streams?.some(x=>x.codec_type==='video')||!(ms>0&&ms<86400000))throw Error('unplayable');
 const key=hash('capture|'+filename);
 d.exec('BEGIN IMMEDIATE');
 try{
  d.prepare('INSERT OR IGNORE INTO recordings VALUES(?,?,?,?,?)').run(key,row.id,filename,st.size,Date.now());
  d.prepare('INSERT OR IGNORE INTO capture_clips VALUES(?,?,?,?)').run(key,row.start,at,ms);
  d.exec('COMMIT');
 }catch(e){d.exec('ROLLBACK');throw e;}
 return ms;
}
// FFmpeg copies the incoming streams. A clip is indexed only after FFmpeg closes it
// and ffprobe verifies it. The next segment keeps recording during verification.
function captureVideo({row,quality,dest,db,onBytes,seconds=300,source}){
 const prefix=row.id+'_'+random()+'_',name=prefix+'%06d.mp4';
 const opts={stdio:['ignore','pipe','ignore'],windowsHide:true,shell:false};
 const input=source?source():spawn('streamlink',['--no-config','--no-plugin-cache','--no-plugin-sideloading',
  '--loglevel','none','--stdout','https://live.nicovideo.jp/watch/'+row.id,quality],opts);
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-n','-protocol_whitelist','pipe','-i','pipe:0',
  '-map','0:v:0','-map','0:a:0?','-c','copy','-f','segment','-segment_time',String(seconds),'-segment_format','mp4',
  '-reset_timestamps','1','-segment_list_type','csv','-segment_list','pipe:1',name],
  {...opts,cwd:dest,stdio:['pipe','pipe','ignore']});
 let first=0,last=Date.now(),lines='',saved=0,failed=false,chain=Promise.resolve(),timer;
 const stop=()=>{if(timer)return;try{input.kill();}catch{}timer=setTimeout(()=>{try{ff.kill();}catch{}},15000);timer.unref();};
 const fail=()=>{failed=true;stop();};
 input.on('error',fail);ff.on('error',fail);
 input.stdout.on('data',()=>{last=Date.now();if(!first){first=last;onBytes(first);}});
 pipeline(input.stdout,ff.stdin,err=>{if(err)fail();});
 ff.stdout.on('data',chunk=>{
  lines+=chunk.toString('ascii');
  const rows=lines.split('\n');lines=rows.pop();
  for(const line of rows){
   const [file,offset]=line.trim().split(',');
   if(!file.startsWith(prefix)||!Number.isFinite(+offset)||+offset<0||!first)continue;
   const at=first+Math.round(+offset*1000);
   chain=chain.then(async()=>{await indexClip(db,dest,file,row,at);saved++;}).catch(fail);
  }
 });
 const done=new Promise(resolve=>ff.once('close',async code=>{
  stop();clearTimeout(timer);await chain;
  resolve({saved,ok:!!saved&&!failed&&code===0});
 }));
 return {stop,done,last:()=>last};
}

function createEngine({dir,comments,clock=Date.now,check=toolsReady,space=freeSpace,headroom=freeStarts,record=captureVideo,verify,sample}){
 dir=path.resolve(dir);
 const dest=archiveDirectory(dir),db=indexDB(dir),writer=comments.createNicoComments497(dir,{clock,readSample:sample});
 const jobs=new Map(),polls=new Map();
 let active=[],missing=[],busy=false,closing=false,configured=0,lastCheck=0,programs,chat,warning='',capacity=null;
 let settings={...defaults};
 try{settings=config(JSON.parse(db.prepare('SELECT settings FROM capture_preferences WHERE id=1').get()?.settings));}catch{}
 const readDB=name=>{
  const file=path.join(dir,name);
  if(!fs.existsSync(file))return null;
  const d=new DatabaseSync(file,{readOnly:true});d.exec('PRAGMA busy_timeout=500');return d;
 };
 const catalog=()=>programs||=readDB('nico-program-archive-v1.sqlite');
 const messages=()=>chat||=readDB('nico-program-comments-v1.sqlite');
 function lookup(id){
  if(!valid(id))return;
  return catalog()?.prepare('SELECT id,title,provider,start,end,lastSeen,profileId,profileKind FROM programs WHERE id=?').get(id);
 }
 const writeAttempt=db.prepare('INSERT OR REPLACE INTO capture_attempts VALUES(?,?,?,?,?)');
 const attempt=db.prepare('SELECT * FROM capture_attempts WHERE id=? AND start=?');
 const remember=(r,reason,delay)=>writeAttempt.run(r.id,r.start,clock(),clock()+delay,reason);
 async function ready(){missing=await check();lastCheck=clock();return missing;}
 function save(c){
  const next=config(c);
  db.prepare('INSERT OR REPLACE INTO capture_preferences VALUES(1,?)').run(JSON.stringify(next));
  configured++;settings=next;warning='';
  let kept=0;
  for(const j of jobs.values())if(!allowed(j.row,next)||++kept>next.limit){j.cancel=true;j.video?.stop();}
  if(!next.enabled){active=[];db.exec('DELETE FROM capture_attempts');}
 }
 async function launch(row){
  const job={row,status:'確認中',cancel:false};
  jobs.set(row.id,job);
  const generation=configured;
  try{
   remember(row,'確認中',30000);
   const permitted=verify?await verify(row):publicLive((await comments.bytes497('https://live.nicovideo.jp/watch/'+row.id,
    AbortSignal.timeout(10000),'text/html',1800000)).toString('utf8'),row,comments);
   if(closing||job.cancel||generation!==configured)return;
   if(!permitted){remember(row,'公開視聴条件を確認できません',180000);return;}
   const fresh=lookup(row.id);
   if(!fresh||fresh.end||fresh.start!==row.start||!allowed(fresh,settings)||fresh.lastSeen<clock()-300000)return;
   if(space(dest)<=settings.reserve){warning='空き容量が不足しています';return;}
   if(headroom()<1){warning='空きメモリが少ないため新しい録画を待機中';remember(row,'メモリ待ち',9000);return;}
   job.status='接続中';
   job.video=record({row,quality:settings.quality,dest,db,onBytes:at=>{job.at=at;job.status='録画中';}});
   const result=await job.video.done;
   if(!closing&&!job.cancel)remember(row,result.ok?'録画ファイル保存済み':'録画を再試行します',result.ok?30000:90000);
  }catch{
   if(!closing&&!job.cancel)try{remember(row,'録画元・ツールを再確認中',120000);}catch{}
  }finally{jobs.delete(row.id);}
 }
 // Per-program polls overlap the preceding window. SQLite deduplicates both
 // these and the ordinary archive collector by program, start and event key.
 function follow(rows,now){
  const live=new Set(rows.map(r=>r.id));
  for(const [id,p] of polls)if(!live.has(id)&&!p.busy)polls.delete(id);
  let slots=12-[...polls.values()].filter(p=>p.busy).length;
  const due=rows.filter(r=>!polls.get(r.id)?.busy&&(polls.get(r.id)?.next||0)<=now);
  due.sort((a,b)=>(polls.get(a.id)?.next||0)-(polls.get(b.id)?.next||0)||Number(jobs.has(b.id))-Number(jobs.has(a.id)));
  // Reserve part of each batch for current recordings. Still advance the
  // oldest waiting programs even when the number of recordings is large.
  const batch=Math.max(0,Math.min(slots,4));
  const chosen=new Set(due.filter(r=>jobs.has(r.id)).slice(0,Math.floor(batch/2)));
  for(const row of due){if(chosen.size>=batch)break;chosen.add(row);}
  for(const row of chosen){
   const p={busy:true,next:now+18000};
   polls.set(row.id,p);
   p.promise=writer.capture(row).then(ok=>{if(!ok)p.next=clock()+60000;}).catch(()=>{p.next=clock()+60000;}).finally(()=>{p.busy=false;});
  }
 }
 async function tick(){
  if(closing||busy||!settings.enabled)return;
  busy=true;
  try{
   const now=clock(),p=catalog();
   capacity=space(dest);
   if(capacity<=settings.reserve){
    warning='空き容量が設定値以下のため一時停止中';
    for(const j of jobs.values()){j.cancel=true;j.video?.stop();}
    return;
   }
   if(!p){warning='自宅サーバーの番組一覧を待っています';return;}
   warning='';
   const rows=p.prepare('SELECT id,start,profileId,profileKind,lastSeen FROM programs WHERE end IS NULL AND lastSeen>=? AND start<=? ORDER BY start,id').all(now-300000,now);
   active=rows.filter(r=>allowed(r,settings));
   const live=new Map(active.map(r=>[r.id,r.start]));
   for(const j of jobs.values()){
    if(j.video&&now-j.video.last()>90000)j.video.stop();
    if(live.get(j.row.id)!==j.row.start){
     const r=lookup(j.row.id);
     if(!r||r.end||r.start!==j.row.start||!allowed(r,settings)){j.cancel=true;j.video?.stop();}
    }
   }
   follow(active,now);
   if(!lastCheck||now-lastCheck>300000)await ready();
   if(closing||!settings.enabled||missing.length)return;
   if(jobs.size>=settings.limit||active.length===0)return;
   const slots=Math.min(3,settings.limit-jobs.size,headroom());
   if(slots<=0){warning='空きメモリが少ないため新しい録画を待機中';return;}
   const candidates=active.filter(r=>!jobs.has(r.id)).map(r=>[r,attempt.get(r.id,r.start)]).filter(([,s])=>!s||s.retry<=now);
   candidates.sort((a,b)=>(a[1]?.last||0)-(b[1]?.last||0));
   for(const [row] of candidates.slice(0,slots)){
    if(!allowed(row,settings))continue;
    const promise=launch(row);const j=jobs.get(row.id);if(j)j.promise=promise;
   }
  }catch{warning='保存先または番組一覧を確認してください';}
  finally{busy=false;}
 }
 const clips=db.prepare('SELECT r.key,r.bytes,c.at,c.ms FROM recordings r JOIN capture_clips c USING(key) WHERE r.program=? AND c.start=? ORDER BY c.at');
 const counts=db.prepare('SELECT COUNT(*) n FROM recordings r JOIN capture_clips c USING(key) WHERE r.program=? AND c.start=?');
 function describe(r){
  const j=jobs.get(r.id),state=attempt.get(r.id,r.start);
  const n=counts.get(r.id,r.start).n;
  const label=j?.status||(r.end?'終了':r.lastSeen<clock()-300000?'一覧確認待ち':!allowed(r,settings)?'対象外':state?.retry>clock()?state.reason:'録画待ち');
  const c=messages()?.prepare('SELECT count,checked,status FROM comment_capture WHERE program=? AND start=?').get(r.id,r.start);
  return {id:r.id,title:r.title,provider:r.provider,start:r.start,closed:!!r.end,n,label,comments:c?.checked?c.count:null,checked:c?.checked,retry:c?.status==='unavailable'};
 }
 function list(params){
  const p=catalog(),q=(params.get('q')||'').trim().slice(0,80);
  const page=Number(params.get('page')||0);
  if(!Number.isSafeInteger(page)||page<0||page>1000000)throw Error('page');
  const tracked=active.filter(r=>jobs.has(r.id));
  const summary={settings,pending:active.length-tracked.length,capacity:capacity??space(dest),missing,warning,running:jobs.size,
   recording:[...jobs.values()].filter(j=>j.status==='録画中').length,targets:active.length};
  if(!p)return {...summary,warning:'公式番組一覧の保存待ち',rows:[]};
  const args=[],mode=params.get('mode');let filter=' WHERE 1=1';
  if(q){filter+=' AND (instr(title,?) OR instr(provider,?) OR id=?)';args.push(q,q,q);}
  if(mode==='live'){filter+=' AND end IS NULL AND lastSeen>=?';args.push(clock()-300000);}
  if(mode==='recording'||mode==='saved'){
   const ids=mode==='recording'?[...jobs.keys()]:db.prepare('SELECT DISTINCT program FROM recordings JOIN capture_clips USING(key)').all().map(r=>r.program);
   filter+=' AND id IN (SELECT value FROM json_each(?))';args.push(JSON.stringify(ids));
  }
  const rows=p.prepare('SELECT id,title,provider,start,end,lastSeen,profileId,profileKind FROM programs'+filter+' ORDER BY start DESC,id LIMIT 31 OFFSET ?').all(...args,page*30);
  return {...summary,more:rows.length>30,rows:rows.slice(0,30).map(describe)};
 }
 function detail(id){
  const r=lookup(id);if(!r)return null;
  return {...describe(r),clips:clips.all(id,r.start)};
 }
 function chatPage(id,params){
  const r=lookup(id);if(!r)return null;
  const from=Number(params.get('from')||r.start),after=Number(params.get('after')||0);
  if(!Number.isSafeInteger(from)||!Number.isSafeInteger(after)||from<0||after<0)throw Error('cursor');
  const rows=messages()?.prepare('SELECT rowid AS seq,at,body FROM comments WHERE program=? AND start=? AND (at,rowid)>(?,?) ORDER BY at,rowid LIMIT 501').all(id,r.start,from,after)||[];
  return {more:rows.length>500,rows:rows.slice(0,500)};
 }
 function media(key){
  if(!/^[a-f0-9]{64}$/.test(key))return;
  const x=db.prepare('SELECT r.filename,r.bytes FROM recordings r JOIN capture_clips c USING(key) WHERE r.key=?').get(key);
  if(!x||!/^lv\d{5,15}_[0-9a-f]{24}_\d{6}\.mp4$/.test(x.filename)||hash('capture|'+x.filename)!==key)return;
  const file=path.join(dest,x.filename);
  if(!fs.existsSync(file))return;
  const st=fs.lstatSync(file);
  if(!st.isFile()||st.nlink!==1||st.size!==x.bytes||fs.realpathSync(file)!==file)return;
  return {file,size:st.size};
 }
 async function close(){
  closing=true;
  for(const j of jobs.values()){j.cancel=true;j.video?.stop();}
  await Promise.allSettled([...jobs.values(),...polls.values()].map(j=>j.promise));
  programs?.close();chat?.close();writer.close();db.close();
 }
 return {tick,save,ready,list,detail,chatPage,media,close};
}

function sendVideo(req,res,media){
 if(!media){res.writeHead(404);return res.end();}
 const {file,size}=media;let start=0,end=size-1;
 if(req.headers.range){
  const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
  if(m&&m[1]){start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]));}
  else if(m&&m[2])start=Math.max(0,size-Number(m[2]));
  else start=size;
  if(start>end||start>=size){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end();}
  res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size);
 }
 res.writeHead(req.headers.range?206:200,{'Content-Length':end-start+1,'Content-Type':'video/mp4','Accept-Ranges':'bytes'});
 if(req.method==='HEAD')return res.end();
 pipeline(fs.createReadStream(file,{start,end}),res,()=>{});
}
function consoleServer(engine,html){
 const server=http.createServer(async(req,res)=>{
  const origin='http://127.0.0.1:'+server.address().port;
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"default-src 'none'; connect-src 'self'; media-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  res.setHeader('Referrer-Policy','no-referrer');
  const json=(status,body={})=>{res.writeHead(status,{'Content-Type':'application/json;charset=utf-8'});res.end(JSON.stringify(body));};
  try{
   if(req.socket.remoteAddress!=='127.0.0.1'||'http://'+req.headers.host!==origin||
      Object.keys(req.headers).some(k=>/^(forwarded|x-forwarded-|cf-|tailscale-)/i.test(k))||
      (req.headers.origin&&req.headers.origin!==origin))return json(403);
   const u=new URL(req.url,origin),p=u.pathname,id=u.searchParams.get('id');
   if(req.method==='GET'&&p==='/'){res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'});return res.end(html);}
   if(req.headers['sec-fetch-site']&&!['same-origin','none'].includes(req.headers['sec-fetch-site']))return json(403);
   if(req.method==='POST'&&p==='/settings'){
    if(req.headers.origin!==origin||req.headers['x-archive-local']!=='1'||req.headers['content-type']!=='application/json')return json(403);
    let raw='';for await(const part of req){raw+=part.toString('utf8');if(raw.length>48000)return json(413);}
    const next=config(JSON.parse(raw));engine.save(next);void engine.tick();return json(200,{ok:true});
   }
   if(!['HEAD','GET'].includes(req.method))return json(405);
   if(p.startsWith('/video/'))return sendVideo(req,res,engine.media(p.slice(7)));
   if(p==='/list')return json(200,engine.list(u.searchParams));
   if(p==='/program'||p==='/comments'){
    const result=p==='/program'?engine.detail(id):engine.chatPage(id,u.searchParams);
    return json(result?200:404,result||{});
   }
   return json(404);
  }catch{if(!res.headersSent)json(400,{error:'設定・保存先を確認してください'});else res.destroy();}
 });
 server.requestTimeout=15000;server.headersTimeout=10000;
 return server;
}
function runConsole(dir,comments,html){
 const engine=createEngine({dir,comments}),server=consoleServer(engine,html);
 let interval,stopped=false;
 async function shutdown(){
  if(stopped)return;stopped=true;clearInterval(interval);server.close();
  const timeout=setTimeout(()=>process.exit(1),26000);timeout.unref();
  try{await engine.close();}finally{process.exit(0);}
 }
 server.on('error',shutdown);
 process.once('disconnect',shutdown);process.once('SIGINT',shutdown);process.once('SIGTERM',shutdown);
 server.listen(3003,'127.0.0.1',async()=>{
  await engine.ready();if(stopped)return;
  interval=setInterval(()=>void engine.tick(),3000);void engine.tick();
 });
}
module.exports={createEngine,consoleServer,runConsole,publicLive,captureVideo,config,allowed};
