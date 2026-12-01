'use strict';
function createEventUpdater({readText,readJson,load,save,parseList,mergeList,collect,compare,clock=Date.now,sleep=ms=>new Promise(r=>setTimeout(r,ms))}){
 let state={events:[],rankings:{},errors:{},discoveredAt:null},loaded=false,busy=false,nextDiscovery=0,nextRank=0,cursor=0,pauseUntil=0;
 const errors={};const status=e=>Number(e?.status||0);
 async function persist(next){await save(next);state=next;}
 return {snapshot:()=>state,async tick(){
  if(busy)return {status:'busy',state};
  busy=true;
  try{
   if(!loaded){const old=await load();if(old?.schema===1&&Array.isArray(old.events)&&old.rankings&&typeof old.rankings==='object'){state=old;nextDiscovery=0;}loaded=true;}
   const now=clock();
   if(now<pauseUntil)return {status:'paused',state};
   if(now>=nextDiscovery){
    nextDiscovery=now+300000;
    try{const found=parseList(await readText('https://site.live.nicovideo.jp/event.html'));const events=mergeList(state.events,found,clock());const nextErrors={...state.errors};delete nextErrors.discovery;await persist({...state,schema:1,events,discoveredAt:clock(),errors:nextErrors});}
    catch(e){errors.discovery='list fetch/parse/save failed';if([401,403,429].includes(status(e)))pauseUntil=now+900000;return {status:'discovery-error',state,errors:{...errors}};}
    delete errors.discovery;
   }
   if(now<nextRank)return {status:'waiting',state};
   nextRank=now+60000;
   // Require a recent successful list; never publish observations for events that have vanished or ended.
   const active=state.events.filter(e=>e.listed&&e.status==='open'&&e.metric&&e.rankingCandidate);
   if(!Number.isFinite(state.discoveredAt)||now-state.discoveredAt>900000||!active.length)return {status:'no-active',state};
   const event=active[cursor++%active.length];
   try{
    let first=true;const ranking=await collect(event,async url=>{if(!first)await sleep(250);first=false;return readJson(url);},clock);
    const changes=compare(state.rankings[event.key],ranking);
    const nextErrors={...state.errors};delete nextErrors[event.key];
    await persist({...state,schema:1,rankings:{...state.rankings,[event.key]:{...ranking,changes}},errors:nextErrors});
    delete errors[event.key];return {status:'ok',state};
   }catch(e){errors[event.key]='ranking fetch/parse/save failed';if([401,403,429].includes(status(e)))pauseUntil=now+900000;return {status:'ranking-error',state,errors:{...errors}};}
  }finally{busy=false;}
 }};
}
module.exports={createEventUpdater};
