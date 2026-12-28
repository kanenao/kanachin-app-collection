'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{DatabaseSync}=require('node:sqlite');
const {readNicoGiftTypesYear,readKickGiftYear}=require('./annual-support-next.cjs');
const {yearBounds,readHistoricalAdArchive,annualAdRanking,readFollowerYearArchive,createAnnualAdStore}=require('./annual-ad-followers-next.cjs');
const {readNicoProgramGiftYear}=require('./annual-program-gifts-next.cjs');
const {withNicoReceipts339}=require('./gift-usage-338.cjs');
const specs={nico:{ad:['points'],programGift:['points'],giftTypes:['points','count'],followers:['increase','latest']},kick:{received:['kicks','giftSubs'],giftTypes:['count'],followers:['increase','latest']}};
const safe=x=>Number.isSafeInteger(x)&&x>=0,clean=(x,fallback)=>typeof x==='string'&&x.trim()?x.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,150):fallback;
function query130(params,now=Date.now()){
 const platform=params.get('platform'),kind=params.get('kind'),mode=params.get('mode'),raw=params.get('year'),pageRaw=params.get('page')||'1';
 if(!Object.hasOwn(specs,platform)||!Object.hasOwn(specs[platform],kind)||!specs[platform][kind].includes(mode)||!/^\d{4}$/.test(raw||'')||! /^[1-9]\d{0,3}$/.test(pageRaw))return null;
 for(const key of ['platform','kind','mode','year','page'])if(params.getAll(key).length>1)return null;
 const year=Number(raw),page=Number(pageRaw);if(!yearBounds(year,now)||page>10000||kind==='followers'&&page>2)return null;return {platform,kind,mode,year,page};
}
const readonly=file=>{if(!fs.existsSync(file))return null;const db=new DatabaseSync(file,{readOnly:true});db.exec('PRAGMA busy_timeout=1500');return db;};
const adStores130=new WeakMap();
function observeAnnualAd130(db,row,owner,now){try{let a=adStores130.get(db);if(!a){a=createAnnualAdStore(db);adStores130.set(db,a);}a.observe(row,owner,now);}catch{}}
function currentAd130(db,year,now){
 if(!db||!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='ad_annual_settings_next'").get())return null;
 const cutoff=db.prepare("SELECT v FROM ad_annual_settings_next WHERE k='cutoff'").get()?.v,b=yearBounds(year,now);if(!Number.isSafeInteger(cutoff)||!b)return null;
 const records=db.prepare('SELECT program,owner,name,points,intervals,first_at AS firstAt,last_good_at AS lastAt,blocked FROM ad_annual_program_next WHERE year=?').all(year);
 return {cutoff,doc:{blockedPrograms:records.filter(r=>r.blocked).map(r=>r.program),rows:records.filter(r=>!r.blocked&&r.intervals>0&&r.firstAt>=b.from&&r.lastAt<b.to&&r.lastAt<=now),insufficient:records.filter(r=>!r.blocked&&!r.intervals).length,conflicts:records.filter(r=>r.blocked).length,observedPrograms:records.length}};
}
function paginate130(rows,mode,page){
 const a=rows.slice().sort((x,y)=>(y[mode]??0)-(x[mode]??0)||String(x.name||x.id).localeCompare(String(y.name||y.id)));let rank=0,last=null;const ranked=a.map((r,i)=>{const v=r[mode];if(i===0||v!==last)rank=i+1;last=v;return {...r,rank};});return {rows:ranked.slice((page-1)*100,page*100),page,total:ranked.length||null,nextPage:page*100<ranked.length?page+1:null};
}
function directory130(db,platform,id){if(!db||!(/^[uc][1-9]\d{0,14}$/.test(id||'')))return null;const r=db.prepare("SELECT v FROM archive_records WHERE k=?").get('creator-directory-307:'+platform+':'+id);if(!r)return null;try{const v=JSON.parse(r.v);if(v.id!==id||v.platform!==platform)return null;return {name:clean(v.name,id),slug:platform==='kick'&&/^[a-z0-9_-]{1,40}$/.test(v.slug||'')?v.slug:null};}catch{return null;}}
function createAnnualRead130(dir,clock=Date.now){
 const cache=new Map();
 function read(q,now=clock()){
  const key=[q.platform,q.kind,q.mode,q.year,q.page].join('|'),cached=cache.get(key);if(cached&&now>=cached.at&&now-cached.at<120000)return cached.doc;
  const b=yearBounds(q.year,now),base={...q,...b,featureReady:true,partial:true,checkedAt:now};
  let a=null,other=null,result=null;
  try{
   a=readonly(path.join(dir,'ranking-public-archive-v1.sqlite'));
   if(q.kind==='followers'){
    const d=readFollowerYearArchive(a,q.platform,q.year,now,q.mode,q.page);result={...d,rows:d.rows.map(r=>({...r,...(directory130(a,q.platform,r.id)||{})})),nextPage:q.page<2?d.nextPage:null};
   }else if(q.platform==='nico'){
    if(q.kind==='programGift'&&a){const d=readNicoProgramGiftYear(dir,q.year,now,withNicoReceipts339,q.page);result={...d,total:d.programCount};}
    else if(q.kind==='giftTypes'&&a){const d=readNicoGiftTypesYear(dir,q.year,now,withNicoReceipts339);result={...d,...paginate130(d.rows,q.mode,q.page)};}
    else if(q.kind==='ad'){
     other=readonly(path.join(dir,'nico-gift-lifetime-v1.sqlite'));const current=currentAd130(other,q.year,now),cutoff=current?.cutoff??now+1;
     result=annualAdRanking(readHistoricalAdArchive(a,q.year,now,cutoff),current?.doc||null,q.year,now,cutoff,q.page);
     result.rows=result.rows.map(r=>({...r,...(directory130(a,'nico',(r.owner.startsWith('user:')?'u':'c')+r.owner.split(':')[1])||{})}));
    }
   }else{
    const scoped=path.join(dir,'kick-webhook-'+crypto.createHash('sha256').update(process.env.KICK_CLIENT_ID||'unset').digest('hex').slice(0,12),'kick-webhook.sqlite');other=readonly(fs.existsSync(scoped)?scoped:path.join(dir,'kick-webhook.sqlite'));
    const d=readKickGiftYear(other,q.year,now);
    if(q.kind==='giftTypes')result={...d,rows:d.totals||[],page:q.page,total:d.totals?.length||null,nextPage:null};
    else {const eligible=d.rows.filter(r=>r.kind===q.mode&&/^[1-9]\d{0,14}$/.test(r.id));result={...d,status:eligible.length?'ok':'waiting',rows:eligible.slice((q.page-1)*100,q.page*100).map(r=>({...r,...(directory130(a,'kick','u'+r.id)||{}),id:'u'+r.id})),page:q.page,total:eligible.length||null,nextPage:q.page*100<eligible.length?q.page+1:null};}
   }
   const doc={...base,...(result||{status:'waiting',rows:[],total:null,nextPage:null}),...q,...b,featureReady:true,partial:true};
   cache.set(key,{at:now,doc});while(cache.size>24)cache.delete(cache.keys().next().value);return doc;
  }catch{return {...base,status:'waiting',rows:[],total:null,nextPage:null};}finally{a?.close();other?.close();}
 }
 return {route(params){const now=clock(),q=query130(params,now);return q?read(q,now):{status:'error',rows:[]};}};
}
module.exports={query130,createAnnualRead130,observeAnnualAd130};
