'use strict';
// Experimental, non-public diagnostic. No BOT attribution or viewer correction.
// Inputs must be collected from the same broadcast and comparable observation windows.
const MINUTE=60000;
function median(values){const v=values.slice().sort((a,b)=>a-b),i=Math.floor(v.length/2);return v.length%2?v[i]:(v[i-1]+v[i])/2;}
function count(v){return Number.isSafeInteger(v)&&v>=0;}
function analyzeViewerObservation(samples,now=Date.now()){
 const result=(status,reasons=[],extra={})=>({status,reasons,...extra});
 if(!Array.isArray(samples)||!Number.isFinite(now)||samples.length<16)return result('insufficient',['sample-count']);
 const rows=samples.slice(-16),last=rows.at(-1),first=rows[0];
 if(!first||!last||typeof first.streamKey!=='string'||!first.streamKey||first.streamKey.length>150||!Number.isFinite(first.startedAt)||first.startedAt>first.at)return result('insufficient',['stream-identity']);
 if(!Number.isFinite(last.at)||last.at>now||now-last.at>2*MINUTE)return result('insufficient',['stale']);
 if(first.at-first.startedAt<20*MINUTE)return result('insufficient',['startup']);
 for(let i=0;i<rows.length;i++){
  const p=rows[i],prev=rows[i-1];
  if(!p||p.streamKey!==first.streamKey||p.startedAt!==first.startedAt||p.official!==true||p.stale!==false||!Number.isFinite(p.at)||p.at>now||!count(p.viewers)||!count(p.chatUsers)||p.chatWindowSeconds!==600||p.chatComplete!==true||typeof p.chatSource!=='string'||!p.chatSource||p.chatSource!==first.chatSource||!Number.isFinite(p.chatAt)||p.chatAt>p.at||p.at-p.chatAt>MINUTE)return result('insufficient',['incomparable-samples']);
  if(prev&&(p.at-prev.at<45e3||p.at-prev.at>90e3||p.chatAt<=prev.chatAt))return result('insufficient',['sample-gap']);
 }
 const before=rows.slice(0,5),after=rows.slice(5);
 const base=median(before.map(p=>p.viewers)),recent=median(after.map(p=>p.viewers)),chatBase=median(before.map(p=>p.chatUsers)),chatRecent=median(after.map(p=>p.chatUsers));
 const step=after[0].viewers-before.at(-1).viewers,delta=recent-base;
 const info={baselineViewers:base,recentViewers:recent,baselineChatUsers:chatBase,recentChatUsers:chatRecent,observations:rows.length};
 if(rows.some(p=>p.raidStatus==='observed'||p.interrupted===true))return result('context',['raid-or-interruption'],info);
 if(base<20||chatBase<3)return result('insufficient',['low-baseline'],info);
 const sustained=delta>=100&&recent>=base*1.8&&after.every(p=>p.viewers>=base+delta*.7);
 const flatChat=chatRecent<=chatBase*1.15&&after.every(p=>p.chatUsers<=chatBase*1.3);
 if(!sustained||!flatChat)return result('no-pattern',[],info);
 if(rows.some(p=>p.raidStatus!=='none-confirmed'))return result('context',['raid-status-unknown'],info);
 return result('review',[step>=Math.max(100,base*.7)?'sustained-step':'sustained-increase','chat-not-rising'],info);
}
module.exports={analyzeViewerObservation};
