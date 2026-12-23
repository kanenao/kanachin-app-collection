'use strict';
// Gap recovery reads public official records only. Actual receipt time and
// post-recovery observation time are different; never invent missed ranks,
// concurrent viewers, raid events, or unreceived Kick Webhooks.
const crypto=require('node:crypto');
const KEY='home-downtime-recovery-315',idOk=x=>/^lv\d{5,15}$/.test(x||''),num=x=>Number.isSafeInteger(x)&&x>=0;
const DAY=86400000,MAX=600,INITIAL={from:Date.parse('2026-12-23T12:45:00Z'),to:Date.parse('2026-12-23T13:14:00Z')};
const timestamp=x=>typeof x==='number'?x:Date.parse(x);
function giftRecords315(raw,job,now){
 if(raw?.meta?.status!==200||!Array.isArray(raw?.data?.histories)||raw.data.histories.length>100)throw Error('invalid official gift history');
 const records=[];let invalid=0,oldest=Infinity;
 for(const x of raw.data.histories){
  const id=String(x?.nicoadId??''),at=x?.startedAt*1000,point=x?.adPoint,name=x?.item?.name;
  if(!/^[1-9]\d{0,19}$/.test(id)||!Number.isSafeInteger(at)||at<job.startedAt||at>now+30000||!num(point)||point>1e9||typeof name!=='string'||!name.trim()||name.length>120){invalid++;continue;}
  oldest=Math.min(oldest,at);if(at<job.from||at>job.to)continue;
  let thumbnail=null;try{const u=new URL(x.item.thumbnailUrl);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&['ir.cdn.nimg.jp','secure-dcdn.cdn.nimg.jp'].includes(u.hostname)&&/^\/(?:nicoad\/)?res\/nage\/thumbnail\/[a-z0-9_-]+\.(?:png|jpe?g|webp|gif)$/i.test(u.pathname)){const t=u.searchParams.get('updatedAt');u.search='';if(/^\d{1,15}$/.test(t||''))u.searchParams.set('updatedAt',t);thumbnail=u.href;}}catch{}
  const key=job.program+':'+crypto.createHash('sha256').update(job.program+'\0official:'+id).digest('hex').slice(0,24);
  records.push({creator:job.creator,kind:'gift',key,programId:job.program,program:job.title||job.program,name,points:point,at,thumbnail,explicit:true,recovered315:true});
 }
 if(invalid&&invalid===raw.data.histories.length)throw Error('invalid official entries');
 const partial=invalid>0||!num(raw.data.nextCount)||raw.data.nextCount>0&&oldest>job.from;
 return {records,partial};
}
function recoveryKey315(job){return [job.kind,job.creator,job.program||'',job.from,job.to].join(':');}
function publicRecovery315(s){
 return {status:s.queue.length?'recovering':'checked',pending:s.queue.length,checked:s.checked,receipts:s.receipts,totals:s.totals,programs:s.programs,partial:s.partial,unavailable:s.unavailable,lastChecked:s.lastChecked,latestGap:s.latestGap||null,notes:'公式公開履歴・実際のギフト明細のみ。停止中の観測順位・同接・未受信Webhookは復元不可。'};
}
function createRecovery315(db,m,{fetcher=fetch,clock=Date.now}={}){
 let busy=false,lastPump=0;const S=db.storage;
 const fresh=()=>({schema:1,seeded:false,last:{},queue:[],checked:0,receipts:0,totals:0,programs:0,partial:0,unavailable:0,lastChecked:null,latestGap:null,pause:{}});
 let s=null;
 const normalize=a=>a?.schema===1&&Array.isArray(a.queue)?a:fresh();
 function add(job){const key=recoveryKey315(job);if(s.queue.length>=MAX||s.queue.some(x=>recoveryKey315(x)===key))return;s.queue.push({...job,attempts:0,due:0});}
 function seed(p,from,to,now){
  if(to<=from||from>now)return;
  from=Math.max(from,now-7*DAY);to=Math.min(to,now);if(to<=from)return;
  const rows=db.recentPrograms(p,from-1800000,to,250),owners=new Map(),programs=new Map();
  for(const r of rows){if(!m.validCreator292(p,r.creator)||!num(r.startedAt)||r.startedAt>to)continue;
   if(!owners.has(r.creator))owners.set(r.creator,r);
   if(p==='nico'&&idOk(r.program)){const old=programs.get(r.program);if(old&&old.creator!==r.creator)programs.set(r.program,{conflict:true});else if(!old)programs.set(r.program,r);}
  }
  for(const r of programs.values())if(!r.conflict)add({kind:'gift',platform:p,creator:r.creator,program:r.program,title:r.title,startedAt:r.startedAt,from,to});
  for(const r of owners.values())if(p==='nico'||/^[a-z0-9_-]{1,40}$/.test(r.slug||''))add({kind:'history',platform:p,creator:r.creator,slug:r.slug||'',from,to});
  s.latestGap={platform:p,from,to}; 
 }
 async function observe(frames,now=clock()){
  if(!s)s=normalize(await S.get(KEY));
  let changed=false;
  if(!s.seeded&&now>=INITIAL.to){s.seeded=true;seed('nico',INITIAL.from,INITIAL.to,now);seed('kick',INITIAL.from,INITIAL.to,now);changed=true;}
  for(const p of ['nico','kick'])if(frames[p]?.entries?.length){
   const at=timestamp(frames[p].fetchedAt),prior=s.last[p];if(!num(at)||at>now||at<= (prior||0))continue;
   if(num(prior)&&prior>0&&at-prior>=300000)seed(p,prior,at,now);
   if(!prior||at-prior>=60000){s.last[p]=at;changed=true;}
  }
  if(changed)await db.tx(storage=>storage.put(KEY,s));
 }
 async function readOfficial(url,max,headers={accept:'application/json'}){
  const r=await fetcher(url,{headers,redirect:'error',signal:AbortSignal.timeout(8000)});
  if(!r.ok){const e=Error('HTTP '+r.status);e.status=r.status;throw e;}
  const stream=r.body?.getReader();if(!stream)throw Error('empty response');
  const parts=[];let bytes=0;try{while(true){const x=await stream.read();if(x.done)break;bytes+=x.value.length;if(bytes>max)throw Error('response size');parts.push(x.value);}}finally{await stream.cancel().catch(()=>{});}
  return Buffer.concat(parts).toString('utf8');
 }
 async function saveOfficial(storage,job,data,now){
  const rows=data.rows.filter(r=>num(r.startedAt)&&r.startedAt<=job.to&&(r.startedAt>=job.from||r.live===true||num(r.endedAt)&&r.endedAt>=job.from));
  // Official public programmes/VODs are archived separately from observed
  // rankings; no rank or average is assigned to these records.
  const scope='home-official-315:'+job.platform+':'+job.creator+':',write={};
  for(const r of rows){if(job.platform==='nico'&&!idOk(r.program))continue;const record={...r,officialCheckedAt:now,recovered315:true};write[scope+String(r.startedAt).padStart(15,'0')+':'+r.program]=record;}
  if(Object.keys(write).length)await storage.put(write);
  if(job.platform==='nico')for(const r of rows)if(idOk(r.program)){
   // Existing observed programmes already have their own jobs, including
   // programmes that are no longer in the live ranking. Newly found ones
   // entirely during the outage also get a gift job.
   const existing=await storage.get('creator-record-292:nico:'+job.creator+':'+r.program.slice(2).padStart(15,'0'));
   if(!existing)add({kind:'gift',platform:'nico',creator:job.creator,program:r.program,title:r.title,startedAt:r.startedAt,from:job.from,to:job.to});
  }
  return rows.length;
 }
 async function pump(now=clock()){
  if(!s||busy||now-lastPump<15000)return;
  const idx=s.queue.findIndex(j=>j.due<=now&&now>=(s.pause[j.platform]||0));if(idx<0)return;lastPump=now;busy=true;
  const job=s.queue[idx];let result=null;
  try{
   if(job.kind==='gift'){
    const raw=JSON.parse(await readOfficial('https://api.gift.nicovideo.jp/v3/contents/nage_agv/'+job.program+'/histories?limit=100',1024*1024));
    result=giftRecords315(raw,job,now);
   }else if(job.kind==='total'){
    const raw=JSON.parse(await readOfficial('https://api.gift.nicovideo.jp/v1/contents/nage_agv/'+job.program+'/totalGiftPoint',65536));
    if(raw?.meta?.status!==200||!num(raw.data?.totalPoint))throw Error('invalid total');result={total:raw.data.totalPoint};
   }else{
    let data=null;
    if(job.platform==='nico'){
     const url='https://live.nicovideo.jp/front/api/v2/user-broadcast-history?providerType='+(job.creator[0]==='c'?'channel':'user')+'&isIncludeNonPublic=false&offset=0&limit=20&withTotalCount=true&providerId='+job.creator.slice(1);
     data=m.nicoOfficialHistory292(JSON.parse(await readOfficial(url,3500000,{accept:'application/json','X-Frontend-Id':'9'})),job.creator,now);
    }else data=m.kickOfficialHistory292(await readOfficial('https://kick.com/'+job.slug+'/videos',6000000,{accept:'text/html','accept-language':'en'}),job.creator,job.slug,now);
    if(!data)throw Error('unverified official history');result={data,partial:data.hasNext===true};
   }
   await db.tx(async storage=>{
    if(job.kind==='gift'){
     await m.saveGiftDetails304(storage,result.records);s.receipts+=result.records.length;
     // Recover the official cumulative total as of the recovery check,
     // not a fabricated total at the time the server was down.
     add({...job,kind:'total'});
    }else if(job.kind==='total'){
     await m.saveGiftDetails304(storage,[{creator:job.creator,kind:'support',key:'official-gift-total:'+job.program,metric:'gift',name:'公式番組累計ギフト（復旧後取得）',program:job.title||job.program,programId:job.program,at:now,points:result.total,explicit:true,recovered315:true}]);s.totals++;
    }else s.programs+=await saveOfficial(storage,job,result.data,now);
    if(result.partial)s.partial++;s.checked++;s.lastChecked=now;s.queue.splice(idx,1);await storage.put(KEY,s);
   });
  }catch(e){
   await db.tx(async storage=>{
    job.attempts++;if(e.status===429){s.pause[job.platform]=now+600000;job.due=now+600000;}else job.due=now+180000;
    if(job.attempts>=3||[400,401,403,404,410].includes(e.status)){s.queue.splice(idx,1);s.unavailable++;s.checked++;}
    s.lastChecked=now;await storage.put(KEY,s);
   }).catch(()=>{});
  }finally{busy=false;}
 }
 async function read(platform,creator){
  const rows=[...await S.list({prefix:'home-official-315:'+platform+':'+creator+':',reverse:true,limit:100})].map(([,r])=>r);
  return rows.length?{status:'ok',rows,hasNext:false,source:'公式公開履歴・自宅復旧保存分（全履歴ではありません）',checkedAt:Math.max(...rows.map(r=>r.officialCheckedAt||0)),storage:'home'}:{status:'waiting',rows:[]};
 }
 return {observe,pump,read,health:()=>s?publicRecovery315(s):null};
}
module.exports={createRecovery315,giftRecords315};
