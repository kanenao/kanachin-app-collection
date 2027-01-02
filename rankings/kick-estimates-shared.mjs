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
 const model='persistence-531';
 if(!Number.isSafeInteger(raw)||raw<0)return {model,real:null,power:null,samples:0,quality:'未取得',surge:0,anomaly:0,raidCandidates:0,chatSamples:0,shortSamples:0,longSamples:0,shortBase:null,longBase:null,observation935:{latestAt:null,shortSpan:0,longSpan:0,shortChat:0,chatSpan:0,beforeChat:0,afterChat:0,viewerReady:false,longReady:false,chatReady:false},reason:'公式同時視聴者数未取得',powerReason:'公式同時視聴者数未取得'};
 // Same-session official observations only. Conflicting values at the same timestamp are excluded.
 const seenPoints=new Map(),conflicts=new Set();
 for(const p of history||[]){if(!Number.isSafeInteger(p?.at)||p.at>now||now-p.at>600000||!Number.isSafeInteger(p.value)||p.value<0)continue;if(seenPoints.has(p.at)&&seenPoints.get(p.at)!==p.value)conflicts.add(p.at);else seenPoints.set(p.at,p.value);}
 const recent=[...seenPoints].filter(([t])=>!conflicts.has(t)).map(([at,value])=>({at,value})).sort((a,b)=>a.at-b.at),n=recent.length;
 const quantile=(a,q)=>{const v=a.slice().sort((a,b)=>a-b);if(!v.length)return null;const i=(v.length-1)*q,j=Math.floor(i);return v[j]+(v[Math.ceil(i)]-v[j])*(i-j);};
 const median=a=>quantile(a,.5)??0,span=x=>x.length>1?x.at(-1).at-x[0].at:0;
 // Equal weight per minute with observations rather than fabricating unobserved intervals.
 const minuteValues=points=>{const buckets=new Map();for(const p of points){const k=Math.floor(p.at/60000),b=buckets.get(k)||[];b.push(p.value);buckets.set(k,b);}return [...buckets.values()].map(median);};
 const short=recent.filter(p=>now-p.at<=300000),shortBins=minuteValues(short),longBins=minuteValues(recent);
 const fresh=recent.length>0&&now-recent.at(-1).at<=90000&&recent.at(-1).value===raw;
 const shortEnough=fresh&&shortBins.length>=3&&span(short)>=120000, longEnough=fresh&&longBins.length>=6&&span(recent)>=300000;
 // Window metadata is validated at ingestion. Require same-viewer-value chat/speaker observations paired within the ingestion tolerance (45 seconds).
 const pairs=new Map(),badPairs=new Set();
 for(const x of engagement||[]){if(!Array.isArray(x)||x.length!==4||!x.every(Number.isSafeInteger)||x[0]>now||now-x[0]>600000||x.slice(1).some(v=>v<0)||!recent.some(p=>p.value===x[1]&&Math.abs(p.at-x[0])<=45000))continue;const old=pairs.get(x[0]);if(old&&(old[1]!==x[1]||old[2]!==x[2]||old[3]!==x[3]))badPairs.add(x[0]);else pairs.set(x[0],x);}
 const ep=[...pairs.values()].filter(x=>!badPairs.has(x[0])).sort((a,b)=>a[0]-b[0]);
 const shortChat=ep.filter(x=>now-x[0]<=300000),chatEnough=shortChat.length>=3&&shortChat.at(-1)[0]-shortChat[0][0]>=90000&&now-shortChat.at(-1)[0]<=120000;
 const ev=(events||[]).filter(e=>Number.isSafeInteger(e.at)&&e.at<=now&&now-e.at<10800000&&Number.isSafeInteger(e.before)&&e.before>=0&&kickRaidEvidence290(e)>0);
 const seen=new Set(),raids=ev.filter(e=>{const k=e.id+'|'+e.start+'|'+e.at;if(seen.has(k))return false;seen.add(k);return true;});
 // Preserve conservative corroborated anomaly correction; silence alone never establishes bot activity.
 const before=ep.filter(x=>now-x[0]>=330000),after=ep.filter(x=>now-x[0]<=300000),espan=x=>x.length>1?x.at(-1)[0]-x[0][0]:0;
 const bv=median(before.map(x=>x[1])),av=median(after.map(x=>x[1])),bc=median(before.map(x=>x[2])),ac=median(after.map(x=>x[2])),ba=median(before.map(x=>x[3])),aa=median(after.map(x=>x[3]));
 const stable=before.length>=4&&espan(before)>=90000&&bv>=50&&Math.max(...before.map(x=>x[1]))<=Math.min(...before.map(x=>x[1]))*1.25;
 const sustained=after.length>=4&&espan(after)>=180000&&now-after[0][0]>=270000&&now-after.at(-1)[0]<=90000&&av>=bv*1.4&&av-bv>=50&&raw>=bv*1.25&&after.every(x=>x[1]>=bv*1.25);
 const agreement=bc>=5&&ba>=10&&ac<=bc*1.1&&aa<=ba*1.15&&ac/Math.max(1,av)<=.65*bc/Math.max(1,bv)&&aa/Math.max(1,av)<=.65*ba/Math.max(1,bv);
 const nearbyRaid=raids.some(e=>now-e.at<=600000);
 const shortBase=shortEnough?Math.round(median(shortBins)):null;
 const anomaly=shortEnough&&chatEnough&&stable&&sustained&&agreement&&!nearbyRaid?Math.round(Math.min(raw*.15,(raw-bv)*.3)):0;
 // Actual unique people cannot be determined. This is a short persistence proxy, not an identification of bots.
 // Do not return raw as a substitute if the independent observations are insufficient.
 const real=shortEnough&&chatEnough?Math.max(0,Math.min(raw-anomaly,shortBase)):null;
 const quality=real===null?'推定根拠不足・観測'+n+'回':'持続視聴参考・観測'+n+'回';
 const reason=real===null?(!shortEnough?'直近5分の同枠視聴観測不足・代用なし':'直近5分の同枠コメント・発言者観測不足・代用なし'):'直近5分の分単位中央値 '+shortBase+'人・コメント/発言者照合 '+shortChat.length+'回'+(anomaly?' ／ 継続した上振れと相対低下の参考補正（BOT未確認）':' ／ BOT未確認')+(real===raw?' ／ 公式値と同値（実観測の持続水準による）':'');
 // Independently measure longer-lived audience from the lower quartile of observed minute medians.
 // Bound by real and current observations; raid adjustment is a separate limit, not double subtraction.
 const longBase=longEnough?Math.round(quantile(longBins,.25)):null;
 const raidBase=raids.length?Math.min(...raids.map(e=>e.before)):real;
 const surge=real===null?0:Math.max(0,Math.min(real-raidBase,raids.reduce((sum,e)=>sum+Math.round(kickRaidEvidence290(e)*(1-(now-e.at)/10800000)),0)));
 const power=real!==null&&longEnough?Math.max(0,Math.min(real-surge,longBase)):null;
 const powerReason=power===null?(real===null?'実質推定の根拠不足・代用なし':'直近10分の同枠持続観測不足・代用なし'):'直近10分の分単位下位25%水準 '+longBase+'人・'+longBins.length+'分観測 ／ レイド関連参考補正 '+surge+'人（実行・移動人数未確認）'+(power===real?' ／ 実質と同値（同一水準・補正上限）':'');
 return {model,real,power,samples:n,quality,surge,anomaly,raidCandidates:raids.length,chatSamples:ep.length,shortSamples:shortBins.length,longSamples:longBins.length,shortBase,longBase,observation935:{latestAt:recent.at(-1)?.at??null,shortSpan:span(short),longSpan:span(recent),shortChat:shortChat.length,chatSpan:espan(shortChat),beforeChat:before.length,afterChat:after.length,viewerReady:shortEnough,longReady:longEnough,chatReady:chatEnough},reason,powerReason};
}
