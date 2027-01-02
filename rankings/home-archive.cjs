'use strict';
// Local persistent archive: the same validated ranking record schemas used by
// the public UI, with no Cloudflare writes. One WAL SQLite DB under DATA.
const os=require('node:os'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{DatabaseSync}=require('node:sqlite');
const {annualGiftBounds627,readNicoAnnualGift627,annualGiftResponse627,readNicoGiftUsage338,readKickGiftUsageFile338,readNicoGiftDetail339,readKickGiftDetail339,pageGiftUsage339,pageGiftDetail339,giftRankMoves339}=require('./gift-usage-338.cjs');
const {createRecovery315}=require('./downtime-recovery.cjs');
const {saveKickCommands319,readKickCommands319}=require('./kick-raid-commands-319.cjs');
const {createEndedEvents318}=require('./ended-events-318.cjs');
const {createDiskCompression323,WAL_LIMIT}=require('./disk-compression-323.cjs');
const validNum=x=>Number.isSafeInteger(x)&&x>=0,stamp=x=>typeof x==='number'?x:Date.parse(x);
function sqliteArchive308(dir){
 fs.mkdirSync(dir,{recursive:true});const db=new DatabaseSync(path.join(dir,'ranking-public-archive-v1.sqlite'));
 db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000; PRAGMA journal_size_limit='+WAL_LIMIT+'; CREATE TABLE IF NOT EXISTS archive_records(k TEXT PRIMARY KEY,v TEXT NOT NULL)');
 const get=db.prepare('SELECT v FROM archive_records WHERE k=?'),put=db.prepare('INSERT INTO archive_records(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v WHERE v<>excluded.v');
 const storage={async get(keys){if(Array.isArray(keys)){const m=new Map();for(const k of keys){const x=get.get(k);if(x)m.set(k,JSON.parse(x.v));}return m;}const x=get.get(keys);return x?JSON.parse(x.v):undefined;},
 async put(a,b){const rows=typeof a==='string'?[[a,b]]:Object.entries(a);for(const [k,v] of rows)put.run(k,JSON.stringify(v));},
 async list(o={}){const where=[],args=[];if(o.prefix){where.push('k>=? AND k<?');args.push(o.prefix,o.prefix+'\uffff');}if(o.start){where.push('k>=?');args.push(o.start);}if(o.startAfter){where.push('k>?');args.push(o.startAfter);}if(o.end){where.push('k<?');args.push(o.end);}args.push(Math.min(2000,o.limit||1000));const q=db.prepare('SELECT k,v FROM archive_records'+(where.length?' WHERE '+where.join(' AND '):'')+' ORDER BY k '+(o.reverse?'DESC':'ASC')+' LIMIT ?');return new Map(q.all(...args).map(r=>[r.k,JSON.parse(r.v)]));}};
 let tail=Promise.resolve();function tx(fn){const task=tail.then(async()=>{db.exec('BEGIN IMMEDIATE');try{const d=await fn(storage);db.exec('COMMIT');return d;}catch(e){db.exec('ROLLBACK');throw e;}});tail=task.catch(()=>{});return task;}
 const recent=db.prepare("SELECT v FROM archive_records WHERE k>=? AND k<? AND json_extract(v,'$.lastSeen')>=? AND json_extract(v,'$.startedAt')<=? ORDER BY json_extract(v,'$.lastSeen') DESC LIMIT ?");
 return {storage,tx,recentPrograms:(p,from,to,limit)=>{const prefix='creator-record-292:'+p+':';return recent.all(prefix,prefix+'\uffff',from,to,Math.min(250,limit)).map(r=>JSON.parse(r.v));},close:()=>db.close(),count:()=>db.prepare('SELECT COUNT(*) AS n FROM archive_records').get().n};
}
function homeFrames308(d,now=Date.now()){
 const frames={};if(d?.server!=='LIVE Ranking Server'||!['OK','partial'].includes(d.status)||now-stamp(d.updatedAt)>45000)return frames;
 for(const [p,k,limit] of [['nico','niconico',100],['kick','kick',50]]){const at=stamp(d[k+'FetchedAt']),source=d[k+'Source'];if(d[k+'Stale']!==false||!Number.isSafeInteger(at)||at>now||now-at>180000||!Array.isArray(d[k])||(p==='nico'&&source!=='ニコニコ生放送・公式直接取得')||(p==='kick'&&source!=='Kick公式API'))continue;
 const entries=d[k].slice(0,limit).map(r=>{
  const x={...r,home:true,overallScore:r.momentumScore,creatorRecordEligible292:!r.held&&!r.stale&&r.live!==false};
  if(p==='nico'){const profile=r.nicoProfile157,id=String(r.userId||'');if(profile&&String(profile.id)===id&&validNum(profile.followers)&&validNum(profile.checkedAt)&&now-profile.checkedAt<86400000&&profile.checkedAt<=now)x.publicProfile={id,followers:profile.followers,checkedAt:profile.checkedAt,avatar:profile.avatar};}
  else{const id=Number(r.kickBroadcasterId??r.kickOfficialId),viewAt=r.rankViewerObservedAt,begin=stamp(r.startedAt);x.viewerBroadcasterId288=Number.isSafeInteger(id)&&id>0?id:null;x.viewerObservedAt287=Number.isSafeInteger(viewAt)&&viewAt>=begin&&viewAt<=now&&now-viewAt<=90000&&!r.rankObservationHeld?.viewers?viewAt:null;x.viewerObservationVerified287=x.viewerObservedAt287!==null&&validNum(r.viewers)&&x.creatorRecordEligible292;
   const obs=stamp(r.webhookChatSampledAt),wm=r.kickRealtime217?.metrics?.receivedComments,wa=r.kickRealtime217?.metrics?.activeUsers,valid=r.chatSubscriptionVerified&&obs>=begin&&obs<=now&&now-obs<=45000;
   x.webhookChatWindowSeconds=valid&&wm?.receivedOnly===true&&wm.source==='公式Webhook受信分'&&wm.status==='fresh'&&wm.at===obs&&wm.seconds===30&&obs-begin>=30000&&wm.value===r.webhookChatReceived?30:null;
   x.webhookActiveWindowSeconds=valid&&wa?.receivedOnly===true&&wa.source==='公式Webhook受信分'&&wa.status==='fresh'&&wa.at===obs&&wa.seconds===600&&obs-begin>=600000&&wa.value===r.webhookActiveReceived?600:null;
  }return x;
 });frames[p]={home:true,status:'ok',stale:false,fetchedAt:new Date(at).toISOString(),entries};
 }return frames;
}
function mergeStat308(a,b){if(!a)return b;if(!b)return a;const newer=(b.lastAt||0)>=(a.lastAt||0)?b:a,best=(b.bestRank??Infinity)<(a.bestRank??Infinity)?b:a;return {...a,...newer,firstAt:Math.min(a.firstAt??Infinity,b.firstAt??Infinity),bestRank:best.bestRank??null,bestAt:best.bestAt??null,peakValue:validNum(a.peakValue)||validNum(b.peakValue)?Math.max(a.peakValue??0,b.peakValue??0):null};}
function mergeDay308(a,b){if(!a)return b;const out={...a,lastSeen:Math.max(a.lastSeen||0,b.lastSeen||0),ranks:{...a.ranks},events:{...a.events}};for(const k of ['ranks','events'])for(const [key,v] of Object.entries(b[k]||{}))out[k][key]=mergeStat308(out[k][key],v);return out;}
function mergeProgram308(a,b){if(!a)return b;const newest=b.lastSeen>a.lastSeen?b:a,oldest=a.firstSeen<b.firstSeen?a:b,disjoint=a.lastSeen<b.firstSeen||b.lastSeen<a.firstSeen,metrics={...a.metrics},rankings={...a.rankings};
 for(const [k,v] of Object.entries(b.metrics||{})){const o=metrics[k];if(!o){metrics[k]=v;continue;}const r=v.at>o.at?v:o,ns=disjoint?(o.averageSamples||1)+(v.averageSamples||1):Math.max(o.averageSamples||1,v.averageSamples||1),sum=disjoint?(o.sum??o.last)+(v.sum??v.last):(r.sum??r.last);metrics[k]={...r,peak:Math.max(o.peak??o.last,v.peak??v.last),average:disjoint?Math.round(sum/ns*10)/10:r.average,averageSamples:disjoint?ns:r.averageSamples,sum};}
 for(const [k,v] of Object.entries(b.rankings||{})){const o=rankings[k];if(!o){rankings[k]=v;continue;}const n=v.lastAt>o.lastAt?v:o,best=v.bestRank<o.bestRank?v:o;rankings[k]={...n,bestRank:best.bestRank,bestAt:best.bestAt};}
 return {...newest,avatar:newest.avatar||oldest.avatar,firstSeen:Math.min(a.firstSeen,b.firstSeen),samples:disjoint?(a.samples||0)+(b.samples||0):Math.max(a.samples||0,b.samples||0),bestRank:Math.min(a.bestRank,b.bestRank),metrics,rankings};
}
// Public, coarse load only: never expose hardware, paths, IPs or process details.
function cpuTotals312(cpus=os.cpus()){let idle=0,total=0;for(const c of cpus){idle+=c.times.idle;total+=Object.values(c.times).reduce((a,b)=>a+b,0);}return {idle,total};}
function cpuPercent312(previous,current){if(!previous||!current)return null;const total=current.total-previous.total,idle=current.idle-previous.idle;return total>0&&idle>=0&&idle<=total?Math.round(100*(total-idle)/total):null;}
function updateHistory312(old,snapshot,now){
 const rows=Array.isArray(old)?old.slice():[];
 if(snapshot?.server!=='LIVE Ranking Server'||!/^hybrid-v\d+\.\d+\.\d+$/.test(snapshot.mode||''))return rows;
 for(const [p,k,limit] of [['nico','niconico',100],['kick','kick',50]]){
  const fetched=stamp(snapshot[k+'FetchedAt']),count=Array.isArray(snapshot[k])?Math.min(limit,snapshot[k].length):null;
  if(!Number.isSafeInteger(fetched)||fetched>now||fetched<=0||count===null||typeof snapshot[k+'Stale']!=='boolean')continue;
  const status=snapshot[k+'Stale']?'stale':'ok',last=rows.find(r=>r.platform===p);
  if(last&&last.fetchedAt===fetched&&last.status===status&&last.version===snapshot.mode)continue;
  rows.unshift({platform:p,at:now,fetchedAt:fetched,count,status,version:snapshot.mode});
 }
 return rows.sort((a,b)=>b.at-a.at).slice(0,40);
}
// Bounded official channel lookup: a top-50 departure alone never proves an offline state.
async function checkRaidDepartures937(checks,{getToken,fetcher=fetch,clock=Date.now}={}){
 if(typeof getToken!=='function'||!Array.isArray(checks))return [];
 const now=clock(),rows=checks.filter(c=>/^[a-z0-9_-]{1,40}$/.test(c?.id||'')&&Number.isSafeInteger(c.lastAt)&&c.lastAt<=now&&now-c.lastAt<=120000).slice(0,3);
 if(!rows.length)return [];
 const token=await getToken();if(typeof token!=='string'||!token)return [];
 const url=new URL('https://api.kick.com/public/v1/channels');for(const id of new Set(rows.map(c=>c.id)))url.searchParams.append('slug',id);
 const r=await fetcher(url,{headers:{authorization:'Bearer '+token,accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(6000)});
 if(!r.ok)throw Error('raid-channel-status-'+r.status);
 const body=await r.text();if(body.length>1024*1024)throw Error('raid-channel-size');const d=JSON.parse(body),at=clock();if(!Array.isArray(d?.data)||d.data.length>3)return [];
 return rows.flatMap(c=>{const hits=d.data.filter(x=>x?.slug===c.id);if(hits.length!==1)return [];const x=hits[0],id=x.broadcaster_user_id;if(x.stream?.is_live!==false||!Number.isSafeInteger(id)||id<=0||(c.broadcaster&&id!==c.broadcaster))return [];
  return [{key:c.key,id:c.id,lastAt:c.lastAt,checkedAt:at,broadcaster:id,offline:true}];});
}

// Keep new departure checks during an in-flight official lookup or cooldown.
// Candidates expire before the 90s evidence deadline; no delayed offline promotion.
function makeRaidDepartureQueue940(clock=Date.now){
 const pending=new Map();
 function valid(c,now){const m=typeof c?.key==='string'&&/^kick-raid-archive-288:(\d{13}):[a-z0-9_-]{1,40}:\d{13}$/.exec(c.key),at=m?Number(m[1]):0;return !!m&&/^[a-z0-9_-]{1,40}$/.test(c.id||'')&&Number.isSafeInteger(c.lastAt)&&c.lastAt<=at&&now>=at&&now-at<=80000&&now-c.lastAt<=120000;}
 function clean(now){for(const [k,c] of pending)if(!valid(c,now))pending.delete(k);}
 function offer(rows){const now=clock();clean(now);for(const c of rows||[])if(valid(c,now))pending.set(c.key,c);while(pending.size>12)pending.delete(pending.keys().next().value);}
 function take(){clean(clock());const rows=[...pending.values()].sort((a,b)=>a.key.localeCompare(b.key)).slice(0,3);for(const c of rows)pending.delete(c.key);return rows;}
 return {offer,take,size:()=>{clean(clock());return pending.size;}};
}

function createHomeArchive308(dir,m,{fetcher=fetch,clock=Date.now,recoveryFetcher=fetch,recoveryEnabled=true,endedEventEnabled=recoveryEnabled,achievementFetcher=fetch,raidGetToken=null,raidFetcher=fetch}={}){
 const db=sqliteArchive308(dir),S=db.storage,scopes=Object.keys(m.ARCHIVE_SCOPES308),state={ready:true,lastCapture:null,lastMigration:null,error:null,migrated:0,migrationComplete:false},legacyOrigin='https://kanachin-app-collection.kanenao0224.workers.dev';let busy=false,migrating=false,lastGift=0,lastDaily={nico:0,kick:0},lastMigration=0,latestNews=null,localBackfill=null,lastLocalBackfill=0,previousCpu=null,lastLoad=0,historyLoaded=false;
 state.monitor312={load:null,history:[]};const diskCompression=createDiskCompression323(dir,{clock});const achievements=typeof m.createHomeAchievements321==='function'?m.createHomeAchievements321(db,{fetcher:achievementFetcher,clock}):null;const endedEvents=endedEventEnabled?createEndedEvents318(db,m,{fetcher:recoveryFetcher,clock}):null;const recovery=recoveryEnabled?createRecovery315(db,m,{fetcher:recoveryFetcher,clock}):null;
 function* localGiftFiles(){
  for(const rootName of ['nico-gift-events-archive-v1','nico-official-gift-events-archive-v1']){const root=path.join(dir,rootName);if(!fs.existsSync(root))continue;
   for(const event of fs.readdirSync(root,{withFileTypes:true}))if(event.isDirectory()&&/^[a-z0-9_-]{2,100}$/i.test(event.name))for(const program of fs.readdirSync(path.join(root,event.name),{withFileTypes:true}))if(program.isDirectory()&&/^lv\d{5,15}$/.test(program.name))for(const file of fs.readdirSync(path.join(root,event.name,program.name),{withFileTypes:true}))if(file.isFile()&&/^\d{4}-\d{2}-\d{2}\.json$/.test(file.name))yield {file:path.join(root,event.name,program.name,file.name),id:program.name};
  }
 }
 async function backfillLocal(now){
  if(now-lastLocalBackfill<60000)return;lastLocalBackfill=now;
  const ledgerPath=path.join(dir,'nico-gift-lifetime-v1.sqlite');if(!fs.existsSync(ledgerPath))return;
  if(!localBackfill)localBackfill=localGiftFiles();
  let ledger;try{ledger=new DatabaseSync(ledgerPath,{readOnly:true});const query=ledger.prepare("SELECT owner FROM programs WHERE id=?");const batch=[];for(let i=0;i<10;i++){const n=localBackfill.next();if(n.done){localBackfill=null;break;}const {file,id}=n.value,owner=/^user:([1-9]\d{0,14})$/.exec(query.get(id)?.owner||'');if(!owner)continue;const st=fs.statSync(file);if(st.size>32*1024*1024)continue;const mark='home-local-gift-file-308:'+crypto.createHash('sha256').update(path.relative(dir,file)).digest('hex');if(await S.get(mark)===st.mtimeMs)continue;const raw=JSON.parse(fs.readFileSync(file,'utf8'));if(raw.schema!==1||!Array.isArray(raw.events))continue;const records=[];for(const e of raw.events){if(typeof e.id!=='string'||!e.id||!validNum(e.point)||!Number.isSafeInteger(e.at)||e.at<1000000000||e.at*1000>now+30000)continue;records.push({creator:'u'+owner[1],kind:'gift',key:id+':'+crypto.createHash('sha256').update(id+'\0'+e.id).digest('hex').slice(0,24),programId:id,program:id,name:typeof e.name==='string'&&e.name?e.name.slice(0,100):'名称未取得',points:e.point,at:e.at*1000,thumbnail:null,explicit:true});}batch.push({mark,mtime:st.mtimeMs,records});}if(batch.length)await db.tx(async s=>{for(const x of batch){await m.saveGiftDetails304(s,x.records);await s.put(x.mark,x.mtime);}});}catch{}finally{ledger?.close();}
 }
 let raidCheckBusy937=false,raidCheckDue937=0;const raidDepartureQueue940=makeRaidDepartureQueue940(clock);
 function scheduleRaidDeparture937(checks){if(typeof raidGetToken!=='function')return;raidDepartureQueue940.offer(checks);if(raidCheckBusy937||clock()<raidCheckDue937)return;const batch=raidDepartureQueue940.take();if(!batch.length)return;raidCheckBusy937=true;raidCheckDue937=clock()+15000;void checkRaidDepartures937(batch,{getToken:raidGetToken,fetcher:raidFetcher,clock}).then(verified=>verified.length?db.tx(st=>m.verifyDepartures288(st,verified,clock())):null).catch(()=>{raidDepartureQueue940.offer(batch);raidCheckDue937=clock()+60000;}).finally(()=>{raidCheckBusy937=false;});}
 async function capture(snapshot,readGift,readOfficial,readKickGift,readFullGift,readCommands,ackCommands){
  if(busy)return;busy=true;try{const now=clock(),frames=homeFrames308(snapshot,now);let raidChecks937=[];
   if(now-lastLoad>=15000){lastLoad=now;try{const current=cpuTotals312(),total=os.totalmem(),free=os.freemem();state.monitor312.load={at:now,cpu:cpuPercent312(previousCpu,current),memory:total>0&&free>=0&&free<=total?Math.round(100*(total-free)/total):null};previousCpu=current;}catch{}}
   if(!historyLoaded){state.monitor312.history=(await S.get('home-monitor-history-312'))||[];historyLoaded=true;}
   const history=updateHistory312(state.monitor312.history,snapshot,now),historyChanged=JSON.stringify(history)!==JSON.stringify(state.monitor312.history);
   if(now-lastGift>=15000){lastGift=now;try{latestNews=readGift();}catch{} }
   await db.tx(async s=>{
    if(historyChanged)await s.put('home-monitor-history-312',history);
    for(const p of ['nico','kick']){const rows=m.creatorObservation292(p,frames[p],now);if(rows.length)await m.saveCreatorObservations292(s,p,rows,now);}
    const input=m.kickObservationInput(frames.kick,now),old=await s.get('kick-observations-287'),next=m.nextKickObservations(old,input,now);
    if(next.changed){await m.saveKickArchive288(s,next.newEvents);raidChecks937=m.departureRequests288(next.newEvents);await m.saveGrowthArchive289(s,next.growthEvents);await m.saveRaidFollowups290(s,next.followups);await m.saveViewerArchive297(s,next.state,next.state.lastWrite);await s.put('kick-observations-287',next.state);}
    if(latestNews?.status==='ok'&&latestNews.checkedAt!==(await s.get('home-archive-gift-at-308'))){
     const raw={...latestNews};
     // Locally acquired per-program receipts are not restricted to public
     // ten-minute news or the 100-entry network payload.
     try{const extra=readFullGift?.(snapshot,now)||[];raw.rows=[...(raw.rows||[]),...extra];}catch{}
     const b=m.historicalGiftBatch304(raw,now);if(b){await m.saveCreatorGifts302(s,b);await m.saveGiftDetails304(s,b.records);await m.saveCreatorDirectory307(s,'nico',m.eventDirectoryRows307(raw,now),now);}
     try{const official=readOfficial(),o=m.collectCreatorGifts302({official,now});await m.saveCreatorGifts302(s,o);await m.saveGiftDetails304(s,m.giftSummaryRecords304(o));}catch{}
     await s.put('home-archive-gift-at-308',latestNews.checkedAt);
    }
    if(['nico','kick'].some(p=>frames[p]&&now-lastDaily[p]>=180000)){let official=null,kickGift=null;try{const d=readOfficial();official={status:'ok',checkedAt:stamp(d.checkedAt),events:d.events};}catch{}try{kickGift=readKickGift?.();}catch{}const obs=m.publicKickObservations(next.state||old,now);obs.evidence=await m.recentRaidEvidence290(s,next.state||old,now);for(const p of ['nico','kick'])if(frames[p]&&now-lastDaily[p]>=180000){const rows=m.dailyRanks293(p,frames[p],{now,news:latestNews,activeEvents:official,kickGift,obs});if(rows.length){await m.saveDailyRanks293(s,p,rows,now);lastDaily[p]=now;}}}
   });scheduleRaidDeparture937(raidChecks937);if(historyChanged)state.monitor312.history=history;if(readCommands&&ackCommands)try{const rows=readCommands();if(rows?.length){const ids=await db.tx(st=>saveKickCommands319(st,rows,now));ackCommands(ids);}}catch{}state.lastCapture=now;state.error=null;void diskCompression.tick(state.monitor312.load,now).catch(()=>{});await backfillLocal(now);if(recovery)try{await recovery.observe(frames,now);}catch{}const liveReady=!!frames.nico?.entries?.length;let endedNetwork=false;if(endedEvents){try{if(liveReady)endedNetwork=await endedEvents.pump(now);state.endedEvents318={...await endedEvents.health(),pausedForLive:!liveReady};}catch{endedNetwork=true;}}if(recovery){if(liveReady&&!endedNetwork)try{await recovery.pump(now);}catch{}state.recovery315={...recovery.health(),pausedForLive:!liveReady};}
  }catch(e){state.error='archive-write-failed';}finally{busy=false;}
 }
 async function mergeLegacy(s,scope,rows){
  const prefix=m.ARCHIVE_SCOPES308[scope][1],write={};
  for(const pair of rows){if(!Array.isArray(pair)||pair.length!==2)continue;const [k,v]=pair;if(typeof k!=='string'||!k.startsWith(prefix)||k.length>300||!v||typeof v!=='object')continue;const old=await s.get(k);
   if(scope.endsWith('-records')){write[k]=mergeProgram308(old,v);continue;}
   if(scope.endsWith('-daily')){write[k]=mergeDay308(old,v);continue;}
   if(scope==='event-results'){await m.saveCreatorGifts302(s,{observations:[v]});continue;}
   if(scope==='event-meta'){await m.saveCreatorGifts302(s,{meta:[v]});continue;}
   if(scope==='support'){await m.saveCreatorGifts302(s,{support:[v]});continue;}
   if(scope.endsWith('-directory')){const p=scope.startsWith('nico')?'nico':'kick',rr=[];if(v.lastStream)rr.push({...v,creator:v.id,lastSeen:v.lastStream,source:'stream',title:v.streamTitle});if(v.lastEvent)rr.push({...v,creator:v.id,lastSeen:v.lastEvent,source:'event'});await m.saveCreatorDirectory307(s,p,rr,clock());const merged=await s.get(k);if(merged&&Array.isArray(v.aliases)){const aliases=[...new Set([...(merged.aliases||[]),...v.aliases.filter(x=>typeof x==='string'&&x.length<=100)])].filter(x=>x!==merged.name).slice(0,8);await s.put(k,{...merged,aliases});}continue;}
   if(scope==='kick-growth'&&old&&Array.isArray(v)&&Array.isArray(old)){const map=new Map([...old,...v].map(r=>[r.id+':'+r.start+':'+r.at,r]));write[k]=[...map.values()].sort((a,b)=>b.at-a.at);continue;}
   if(!old)write[k]=v;
  }if(Object.keys(write).length)await s.put(write);
 }
 // One immutable export page per minute; failed Cloudflare reads back off
 // for 10 minutes, preserving the cursor across process restarts.
 async function migrate(force=false){
  const now=clock();if(migrating||!force&&now-lastMigration<60000)return;lastMigration=now;migrating=true;
  try{const progress=await S.get('home-archive-migration-308')||{scopeIndex:0,cursor:null,count:0};if(progress.scopeIndex>=scopes.length){state.migrationComplete=true;state.migrated=progress.count;return;}
   if(!force&&progress.nextAt>now)return;const scope=scopes[progress.scopeIndex],url=new URL('/api/legacy-ranking-archive',legacyOrigin);url.searchParams.set('scope',scope);if(progress.cursor)url.searchParams.set('after',progress.cursor);
   const res=await fetcher(url,{headers:{accept:'application/json'},signal:AbortSignal.timeout(12000),redirect:'manual'});if(!res.ok)throw Error('legacy unavailable');const d=await res.json(),max=m.ARCHIVE_SCOPES308[scope][2];if(d.status!=='ok'||d.scope!==scope||!Array.isArray(d.rows)||d.rows.length>max||!m.validLegacyCursor308(scope,d.nextCursor)||d.nextCursor===progress.cursor&&d.nextCursor!==null)throw Error('invalid export');
   await db.tx(async s=>{await mergeLegacy(s,scope,d.rows);const next={scopeIndex:progress.scopeIndex+(d.nextCursor?0:1),cursor:d.nextCursor,count:progress.count+d.rows.length,nextAt:now+60000};await s.put('home-archive-migration-308',next);state.migrated=next.count;state.migrationComplete=next.scopeIndex>=scopes.length;});state.lastMigration=now;
  }catch{await db.tx(async s=>{const p=await s.get('home-archive-migration-308')||{scopeIndex:0,cursor:null,count:0};await s.put('home-archive-migration-308',{...p,nextAt:now+600000});});}finally{migrating=false;}
 }
 const giftUsageCache338=new Map(),giftDetailCache339=new Map();let annualGiftCache627=null,annualGiftAttempt627=0;
 async function route(u){
  const p=u.searchParams.get('platform'),id=u.searchParams.get('id'),cursor=u.searchParams.get('before'),kind=u.searchParams.get('recordKind')||'gift',path=u.pathname.split('/').pop(),valid=()=>m.validCreator292(p,id);
  if(path==='gift-usage'){const sort=u.searchParams.get('sort')||'count',page=Number(u.searchParams.get('page')||'1');if(!['nico','kick'].includes(p)||!['count','points'].includes(sort)||!Number.isSafeInteger(page)||page<1||page>10000)return {status:'error',rows:[],recent:[]};const now=clock(),cached=giftUsageCache338.get(p);if(cached&&now-cached.checkedAt<30000&&now>=cached.checkedAt)return pageGiftUsage339(cached,sort,page);try{let result=p==='nico'?readNicoGiftUsage338(dir,now):readKickGiftUsageFile338(dir,now);if(result.status==='ok'){if(p==='nico')result=giftRankMoves339(result,cached);giftUsageCache338.set(p,result);return pageGiftUsage339(result,sort,page);}}catch{}return cached?pageGiftUsage339({...cached,status:'stale'},sort,page):{status:'unavailable',platform:p,rows:[],recent:[]};}
  if(path==='nico-annual-support'){
   const now=clock(),raw=u.searchParams.get('year')||'',year=Number(raw);
   if(p!=='nico'||!/^\d{4}$/.test(raw)||!annualGiftBounds627(year,now))return {status:'error',rows:[]};
   if(annualGiftCache627&&(now<annualGiftCache627.checkedAt||now-annualGiftCache627.checkedAt>900000))annualGiftCache627=null;
   if((!annualGiftCache627||now-annualGiftCache627.checkedAt>=120000)&&(now<annualGiftAttempt627||!annualGiftAttempt627||now-annualGiftAttempt627>=30000)){annualGiftAttempt627=now;try{annualGiftCache627=readNicoAnnualGift627(dir,now);}catch{}}
   const d=annualGiftResponse627(annualGiftCache627,year,now);
   return {...d,stale:annualGiftCache627!==null&&now-annualGiftCache627.checkedAt>=120000};
  }
  if(path==='gift-usage-detail'){const name=u.searchParams.get('name')||'',cp=Number(u.searchParams.get('creatorPage')||'1'),pp=Number(u.searchParams.get('programPage')||'1');if(!['nico','kick'].includes(p)||!name.trim()||name.length>100||/[\u0000-\u001f\u007f]/.test(name)||![cp,pp].every(x=>Number.isSafeInteger(x)&&x>=1&&x<=10000))return {status:'error'};const now=clock(),key=p+'|'+name,old=giftDetailCache339.get(key);if(old&&now-old.checkedAt<30000&&now>=old.checkedAt)return pageGiftDetail339(old,cp,pp);try{const d=p==='nico'?readNicoGiftDetail339(dir,name,now):readKickGiftDetail339(dir,name,now);if(d.status==='ok'){giftDetailCache339.delete(key);giftDetailCache339.set(key,d);while(giftDetailCache339.size>8)giftDetailCache339.delete(giftDetailCache339.keys().next().value);return pageGiftDetail339(d,cp,pp);}}catch{}return old?pageGiftDetail339({...old,status:'stale'},cp,pp):{status:'unavailable',platform:p,name};}
  if(path==='creator-achievements'){if(p!=='nico'||!m.validAchievementUser321(id))return {status:'error',rows:[]};return achievements?achievements.read(id,Number(u.searchParams.get('page')||'1')):{status:'unavailable',rows:[]};}
  if(path==='creator-official-recovery'){if(!valid())return {status:'error'};return recovery?recovery.read(p,id):{status:'waiting',rows:[]};}
  if(path==='creator-search'){const q=u.searchParams.get('q')||'',after=u.searchParams.get('after');if(!['nico','kick'].includes(p)||q.length>120||after!==null&&!m.validSearchCursor307(p,after))return {status:'error'};return {...await m.searchCreatorDirectory307(S,p,q,after),indexComplete:state.migrationComplete,storage:'home'};}
  if(path==='creator-records'){if(!valid())return {status:'error'};return {...await m.readCreatorRecords292(S,p,id,cursor),storage:'home',migrationComplete:state.migrationComplete};}
  if(path==='creator-daily'){if(!valid())return {status:'error'};return {...await m.readDailyRanks293(S,p,id,cursor),storage:'home'};}
  if(path==='creator-gifts'){if(p!=='nico'||!valid()||!m.validGiftKind304(kind))return {status:'error'};const before=u.searchParams.get('recordsBefore'),data=await m.readCreatorGifts302(S,id,cursor),details=await m.readGiftDetails304(S,id,before,kind),recent=kind==='gift'?details.records.filter(r=>clock()-r.at<=600000).slice(0,30):[];return {...data,...details,recent:recent.map(r=>({name:r.name,points:r.points,at:r.at,program:r.program,thumbnail:r.thumbnail})),newsChecked:latestNews?.checkedAt||null,storage:'home',migrationComplete:state.migrationComplete,endedRecovery:state.endedEvents318||null};}
  if(path==='creator-official-ranks'){if(!valid())return {status:'error'};const raw=u.searchParams.get('programs')||'[]';if(raw.length>20000)return {status:'error'};const rows=JSON.parse(raw);return {status:'ok',matches:await m.matchOfficialRanks299(S,p,id,u.searchParams.get('slug')||'',rows)};}
  if(path==='creator-insights'){if(p!=='kick'||!valid())return {status:'error'};const d=await m.readCreatorRecords292(S,p,id,null),latest=d.rows.slice().sort((a,b)=>b.lastSeen-a.lastSeen)[0],handle=d.profile?.slug||(id.startsWith('s')?id.slice(1):'');if(!handle)return {status:'waiting',session:null,raids:[],nextCursor:null};const result=await m.readCreatorInsights294(S,handle,latest?.slug===handle?latest.startedAt:null,cursor);return cursor?result:{...result,commands319:await readKickCommands319(S,handle,null,clock())};}
  if(path==='kick-raid-archive'){const d=await m.readKickArchive288(S,cursor);return cursor?d:{...d,commands319:await readKickCommands319(S,null,null,clock())};}
  if(path==='kick-raid-commands')return readKickCommands319(S,u.searchParams.get('slug'),cursor,clock());
  if(path==='kick-growth-archive')return m.readGrowthArchive289(S,cursor);
  if(path==='kick-viewer-observations'){const data=await S.get('kick-observations-287'),d=m.publicKickObservations(data);d.evidence=await m.recentRaidEvidence290(S,data);return d;}
  if(path==='kick-viewer-rank-archive'){const n=k=>u.searchParams.has(k)?Number(u.searchParams.get(k)):null;return m.readViewerArchive297(S,{creator:u.searchParams.get('creator'),start:n('start'),through:n('through'),before:cursor});}
  if(path==='health')return {status:'ok',...state,compression323:diskCompression.health(),rows:db.count()};return {status:'error'};
 }
 return {capture,migrate,route,health:()=>({...state,compression323:diskCompression.health()}),close:()=>{diskCompression.close();db.close();},storage:S};
}
module.exports={sqliteArchive308,homeFrames308,mergeDay308,mergeProgram308,createHomeArchive308,cpuPercent312,updateHistory312};

function fullGiftRows308(snapshot,stats,now){
 const out=[];if(snapshot?.niconicoStale!==false)return out;
 for(const r of (snapshot.niconico||[]).slice(0,100)){const userId=String(r.userId||'');if(!/^lv\d{5,15}$/.test(r.id||'')||!/^[1-9]\d{0,14}$/.test(userId)||r.channelId||['channel','official'].includes(r.providerKind))continue;
  const data=stats.preferredGiftDetails176(r.id,now,5000);if(!Array.isArray(data?.recent))continue;
  const recent=[];for(const e of data.recent){if(typeof e.id!=='string'||!e.id||!validNum(e.point)||!Number.isSafeInteger(e.at)||e.at>now+30000)continue;recent.push({key:crypto.createHash('sha256').update(r.id+'\0'+e.id).digest('hex').slice(0,24),name:typeof e.name==='string'&&e.name?e.name:'名称未取得',point:e.point,at:e.at,thumbnail:e.thumbnail});}
  out.push({id:r.id,userId,name:r.name,recent});
 }return out;
}
module.exports.fullGiftRows308=fullGiftRows308;
