'use strict';
// Read-only export of observed follower rankings. No account directory or invented data.
const {createFollowerStore}=require('./follower-history.cjs');
const periods=['total','day','week','month'],platforms=['niconico','kick'];
function buildFollowerBoard(snapshot,{now=Date.now(),limit=50}={}){
 if(!Number.isSafeInteger(now)||now<0||!Number.isSafeInteger(limit)||limit<1||limit>100)throw Error('invalid board options');
 const store=createFollowerStore({clock:()=>now});store.restore(snapshot);
 const boards={};
 for(const platform of platforms){
  const p={};
  for(const period of periods){
   const rows=store.ranking(platform,period,limit).map(x=>({id:x.id,rank:x.rank,value:x.value,count:x.count,observedAt:x.observedAt,source:x.source,changes:x.changes}));
   p[period]={status:rows.length?'observed':'insufficient',rows};
  }
  boards[platform]=p;
 }
 return {schema:1,generatedAt:now,scope:'observed-accounts-only',boards};
}
module.exports={buildFollowerBoard};
