// Same evidence-based model as the public V23 ranking. Regression checks enforce equivalence.
function kickRaidEvidence290(e){
 if(!e||!Number.isSafeInteger(e.delta)||e.delta<=0)return 0;
 const d=e.senderCandidate,ended=e.endedCandidate,ref=e.reference;
 if(e.sourceStatus==='correlated'&&d&&Number.isSafeInteger(d.drop)&&d.drop>0)return Math.min(e.delta,d.drop);
 if(e.sourceStatus==='ended-candidate'&&ended&&Number.isSafeInteger(ended.lastViewers)&&ended.lastViewers>0)return Math.min(e.delta,ended.lastViewers);
 // A user-supplied public report may corroborate the observation, never replace the official observed delta.
 if(ref?.kind==='provided-public-reference'&&ref.confirmed===false&&Number.isSafeInteger(ref.reportedCount)&&ref.reportedCount>0)return Math.min(e.delta,ref.reportedCount);
 return 0;
}
export function estimateKick287(raw,history,events,now,engagement=[]){
 if(!Number.isSafeInteger(raw)||raw<0)return {real:null,power:null,samples:0,quality:'未取得',surge:0,anomaly:0,raidCandidates:0,chatSamples:0,reason:'公式同時視聴者数未取得'};
 const recent=history.filter(x=>x.at<=now&&now-x.at<=600000),n=recent.length;
 const median=a=>{const v=a.slice().sort((a,b)=>a-b);return v.length?(v.length%2?v[(v.length-1)/2]:(v[v.length/2-1]+v[v.length/2])/2):0;};
 const ev=events.filter(e=>Number.isSafeInteger(e.at)&&e.at<=now&&now-e.at<10800000&&Number.isSafeInteger(e.before)&&e.before>=0&&kickRaidEvidence290(e)>0);
 const seen=new Set(),raids=ev.filter(e=>{const k=e.id+'|'+e.start+'|'+e.at;if(seen.has(k))return false;seen.add(k);return true;});
 // Use both independently measured 30-second messages and 10-minute unique senders from the same channel.
 // Quiet audiences are legitimate; never estimate bots from a small chat/viewer ratio alone.
 const ep=engagement.filter(x=>Array.isArray(x)&&x.length===4&&x.every(Number.isSafeInteger)&&x[0]<=now&&now-x[0]<=600000&&x.slice(1).every(v=>v>=0)).sort((a,b)=>a[0]-b[0]);
 const before=ep.filter(x=>now-x[0]>=330000),after=ep.filter(x=>now-x[0]<=300000),span=x=>x.length>1?x.at(-1)[0]-x[0][0]:0;
 let anomaly=0,reason='異常増加の補正なし・BOT未確認';
 const bv=median(before.map(x=>x[1])),av=median(after.map(x=>x[1])),bc=median(before.map(x=>x[2])),ac=median(after.map(x=>x[2])),ba=median(before.map(x=>x[3])),aa=median(after.map(x=>x[3]));
 const stable=before.length>=4&&span(before)>=90000&&bv>=50&&Math.max(...before.map(x=>x[1]))<=Math.min(...before.map(x=>x[1]))*1.25;
 const sustained=after.length>=4&&span(after)>=180000&&now-after[0][0]>=270000&&now-after.at(-1)[0]<=90000&&av>=bv*1.4&&av-bv>=50&&raw>=bv*1.25&&after.every(x=>x[1]>=bv*1.25);
 const agreement=bc>=5&&ba>=10&&ac<=bc*1.1&&aa<=ba*1.15&&ac/Math.max(1,av)<=.65*bc/Math.max(1,bv)&&aa/Math.max(1,av)<=.65*ba/Math.max(1,bv);
 const nearbyRaid=raids.some(e=>now-e.at<=600000);
 if(stable&&sustained&&agreement&&!nearbyRaid){anomaly=Math.round(Math.min(raw*.15,(raw-bv)*.3));reason='継続した上振れとコメント・発言者の相対低下を観測（参考補正・BOT未確認）';}
 else if(!stable||after.length<3||span(after)<60000)reason='比較観測不足・補正なし';
 else if(nearbyRaid)reason='レイド候補があるため異常増加補正を保留';
 const real=Math.max(0,raw-anomaly);
 // A transfer candidate contributes at most its measured gain; decay to zero over 3h.
 // Bound the sum by the retained gain over the earliest candidate baseline, not by unverified bot or raid headcounts.
 const base=raids.length?Math.min(...raids.map(e=>e.before)):real;
 const surge=Math.max(0,Math.min(real-base,raids.reduce((sum,e)=>sum+Math.round(kickRaidEvidence290(e)*(1-(now-e.at)/10800000)),0)));
 const power=Math.max(0,real-surge);
 return {real,power,samples:n,quality:before.length<4||after.length<4||span(before)<90000||span(after)<180000?'暫定・観測'+n+'回':'観測ベース・'+n+'回',surge,anomaly,raidCandidates:raids.length,chatSamples:ep.length,reason};
}
