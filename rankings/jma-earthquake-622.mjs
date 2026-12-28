// JMA official public PULL earthquake bulletins. This is NOT an EEW receiver.
export const JMA_EQ_HIGH='https://www.data.jma.go.jp/developer/xml/feed/eqvol.xml';
export const JMA_EQ_LONG='https://www.data.jma.go.jp/developer/xml/feed/eqvol_l.xml';
export const JMA_EQ_PAGE='https://www.jma.go.jp/bosai/map.html#contents=earthquake_map';
const MIN=60000,DAY=86400000,MAX_DATA=1048576,MAX_DOCS=8;
const validDocument=/^https:\/\/www\.data\.jma\.go\.jp\/developer\/xml\/data\/\d{14}_\d+_(VXSE51|VXSE52|VXSE53)_\d{6}\.xml$/;
const types={VXSE51:'震度速報',VXSE52:'震源に関する情報',VXSE53:'震源・震度に関する情報'};
const infoKinds={VXSE51:'震度速報',VXSE52:'震源速報',VXSE53:'地震情報'};
const intensityLabels={'1':'1','2':'2','3':'3','4':'4','5-':'5弱','5+':'5強','6-':'6弱','6+':'6強','7':'7','5弱':'5弱','5強':'5強','6弱':'6弱','6強':'6強'};
function unescapeXml(s){return s.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g,(_,e)=>{if(e[0]!=='#')return {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[e];const n=e[1]==='x'?parseInt(e.slice(2),16):Number(e.slice(1));if(!Number.isInteger(n)||n<32&&![9,10,13].includes(n)||n>0x10ffff||n>=0xd800&&n<=0xdfff)throw Error('XML entity');return String.fromCodePoint(n)})}
function xmlTree(xml){
 if(typeof xml!=='string'||xml.length>MAX_DATA||/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error('XML invalid');
 const root={name:'',children:[],text:'',attrs:{}},stack=[root];let pos=0,count=0;
 const tokens=/<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\/?[A-Za-z_][\w:.-]*(?:\s+[A-Za-z_][\w:.-]*\s*=\s*(?:"[^"]*"|'[^']*'))*\s*\/?>|[^<]+/g;
 for(const m of xml.matchAll(tokens)){
  if(m.index!==pos)throw Error('XML token');const t=m[0];pos+=t.length;
  const p=stack.at(-1);
  if(t.startsWith('<?')||t.startsWith('<!--'))continue;
  if(t.startsWith('<![CDATA[')){p.text+=t.slice(9,-3);continue}
  if(t.startsWith('</')){const n=t.slice(2,-1).trim();if(stack.length===1||p.qname!==n)throw Error('XML mismatched');stack.pop();continue}
  if(t.startsWith('<')){
   const name=/^<([A-Za-z_][\w:.-]*)/.exec(t)?.[1];if(!name||++count>50000||stack.length>40)throw Error('XML bounds');
   const attrs={};for(const a of t.matchAll(/\s+([A-Za-z_][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)){attrs[a[1]]=unescapeXml(a[2]??a[3]);}
   const node={name:name.split(':').at(-1),qname:name,children:[],text:'',attrs};p.children.push(node);
   if(!t.endsWith('/>'))stack.push(node);continue;
  }
  p.text+=unescapeXml(t);
 }
 if(pos!==xml.length||stack.length!==1||root.children.length!==1||root.text.trim())throw Error('XML malformed');return root.children[0];
}
const child=(n,k)=>n?.children.find(x=>x.name===k);
const children=(n,k)=>n?.children.filter(x=>x.name===k)||[];
const value=(n,...keys)=>keys.reduce((p,k)=>child(p,k),n)?.text.trim()||null;
function stamp(s){const m=typeof s==='string'?/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(?:Z|([+-])(\d{2}):(\d{2}))$/.exec(s):null;if(!m)return null;const [y,month,day,h,min,sec]=m.slice(1,7).map(Number);if(month<1||month>12||day<1||day>new Date(Date.UTC(y,month,0)).getUTCDate()||h>23||min>59||sec>59||m[7]&&(Number(m[8])>14||Number(m[9])>59||Number(m[8])===14&&Number(m[9])!==0))return null;const v=Date.parse(s);return Number.isFinite(v)?v:null;}
const textBound=(s,n)=>typeof s==='string'&&s.trim()&&[...s.trim()].length<=n?s.trim():null;
export function parseJmaFeed622(xml,now,kind='high'){
 const tree=xmlTree(xml);if(tree.name!=='feed'||tree.attrs.xmlns!=='http://www.w3.org/2005/Atom')throw Error('feed root');
 const updatedAt=stamp(value(tree,'updated'));if(!updatedAt||updatedAt>now+MIN*2)throw Error('feed timestamp');
 const id=value(tree,'id'),title=value(tree,'title'),prefix=kind==='high'?'short_':'long_';
 // JMA long feed deliberately shares the canonical Atom id base with high feed.
 if(typeof id!=='string'||!id.startsWith(JMA_EQ_HIGH+'#'+prefix)||!/^\d+$/.test(id.slice((JMA_EQ_HIGH+'#'+prefix).length))||title!==(kind==='high'?'高頻度（地震火山）':'長期（地震火山）'))throw Error('feed identity');
 const seen=new Set(),entries=[];
 for(const e of children(tree,'entry')){
  const url=value(e,'id'),m=validDocument.exec(url||''),publishedAt=stamp(value(e,'updated')),title=value(e,'title');
  const link=children(e,'link').find(x=>x.attrs.type==='application/xml')?.attrs.href;
  if(!m||url!==link||title!==types[m[1]]||value(e,'author','name')!=='気象庁'||!publishedAt||publishedAt>now+2*MIN||publishedAt<now-7*DAY||seen.has(url))continue;
  seen.add(url);entries.push({url,type:m[1],publishedAt});
 }
 entries.sort((a,b)=>b.publishedAt-a.publishedAt||b.url.localeCompare(a.url));
 return {updatedAt,entries};
}
export function parseJmaBulletin622(xml,entry,now){
 const m=validDocument.exec(entry?.url||'');if(!m||entry.type!==m[1])throw Error('document path');
 const tree=xmlTree(xml);if(tree.name!=='Report'||tree.attrs.xmlns!=='http://xml.kishou.go.jp/jmaxml1/')throw Error('document root');
 const ctl=child(tree,'Control'),head=child(tree,'Head'),body=child(tree,'Body'),status=value(ctl,'Status');
 if(status==='訓練'||status==='試験')return null;
 if(status!=='通常'||value(ctl,'Title')!==types[entry.type]||!value(ctl,'PublishingOffice')?.startsWith('気象庁')||head?.attrs.xmlns!=='http://xml.kishou.go.jp/jmaxml1/informationBasis1/'||value(head,'InfoKind')!==infoKinds[entry.type])throw Error('document identity');
 const id=value(head,'EventID'),infoType=value(head,'InfoType'),issueAt=stamp(value(ctl,'DateTime')),reportAt=stamp(value(head,'ReportDateTime'));
 if(!/^\d{14}$/.test(id||'')||!['発表','訂正','取消'].includes(infoType)||!issueAt||!reportAt||issueAt>now+2*MIN||reportAt>now+2*MIN||Math.abs(issueAt-entry.publishedAt)>10*MIN)throw Error('document time or ID');
 const common={id,type:entry.type,label:types[entry.type],infoType,issueAt,reportAt,publishedAt:entry.publishedAt,url:entry.url};
 if(infoType==='取消')return {...common,cancelled:true,originAt:null,detectedAt:null,area:null,magnitude:null,maxIntensity:null,tsunami:null,feltAreas:[]};
 if(!body||body.attrs.xmlns!=='http://xml.kishou.go.jp/jmaxml1/body/seismology1/')throw Error('document body');
 const eq=child(body,'Earthquake'),originAt=stamp(value(eq,'OriginTime')),detectedAt=entry.type==='VXSE51'?stamp(value(head,'TargetDateTime')):null;
 const area=textBound(value(eq,'Hypocenter','Area','Name'),80);
 const mag=value(eq,'Magnitude'),magnitude=mag&&/^\d{1,2}(?:\.\d{1,2})?$/.test(mag)&&Number(mag)<=10?Number(mag):null;
 const observation=child(child(body,'Intensity'),'Observation'),maxIntensity=intensityLabels[value(observation,'MaxInt')]||null;
 const feltAreas=maxIntensity?[...new Set(children(observation,'Pref').flatMap(p=>children(p,'Area')).filter(a=>intensityLabels[value(a,'MaxInt')]===maxIntensity).map(a=>textBound(value(a,'Name'),80)).filter(Boolean))].slice(0,4):[];
 const comments=children(child(body,'Comments'),'ForecastComment').map(c=>textBound(value(c,'Text'),240)).filter(s=>s&&s.includes('津波'));
 const tsunami=comments.length?comments.join(' '):null;
 if(originAt&&originAt>reportAt+2*MIN||detectedAt&&detectedAt>reportAt+2*MIN)throw Error('future origin');
 return {...common,cancelled:false,originAt,detectedAt,area,magnitude,maxIntensity,tsunami,feltAreas};
}
async function fetchText(url,fetcher,max){
 const response=await fetcher(url,{headers:{accept:'application/atom+xml, application/xml, text/xml'},redirect:'error',signal:AbortSignal.timeout(6500)});
 if(!response.ok||Number(response.headers.get('content-length')||0)>max||!response.body)throw Error('HTTP '+response.status);
 const reader=response.body.getReader(),d=new TextDecoder('utf-8',{fatal:true});let n=0,s='';
 try{while(true){const r=await reader.read();if(r.done)break;n+=r.value.length;if(n>max){await reader.cancel();throw Error('size')};s+=d.decode(r.value,{stream:true})}return {text:s+d.decode(),bytes:n}}finally{reader.releaseLock()}
}
const newer=(a,b)=>b.issueAt-a.issueAt||({'取消':3,'訂正':2,'発表':1}[b.infoType]-{'取消':3,'訂正':2,'発表':1}[a.infoType])||b.reportAt-a.reportAt||b.publishedAt-a.publishedAt||b.type.localeCompare(a.type);
export function summarizeJma622(documents,now,confirmed){
 const map=new Map();
 for(const d of documents){if(!d||!d.id||now-d.issueAt>7*DAY)continue;const rows=map.get(d.id)||[];rows.push(d);map.set(d.id,rows)}
 const events=[];
 for(const rows of map.values()){
  rows.sort(newer);const d=rows[0];const conflict=rows.some(x=>x!==d&&x.issueAt===d.issueAt&&x.infoType===d.infoType&&x.type===d.type&&['maxIntensity','area','magnitude','originAt','tsunami'].some(k=>x[k]!==d[k]));
  if(conflict){events.push({...d,conflict:true,originAt:null,detectedAt:null,area:null,magnitude:null,maxIntensity:null,tsunami:null,feltAreas:[],new:false,important:false});continue}
  const occurred=d.originAt??d.detectedAt;
  const fresh=confirmed===true&&!d.cancelled&&occurred!=null&&occurred<=now&&now-occurred<=5*MIN&&d.issueAt<=now&&now-d.issueAt<=5*MIN;
  events.push({...d,new:fresh,important:fresh&&['4','5弱','5強','6弱','6強','7'].includes(d.maxIntensity)});
 }
 return events.sort((a,b)=>b.issueAt-a.issueAt).slice(0,5);
}
export async function refreshJma622({fetcher=fetch,now=Date.now(),prior=null}={}){
 const state={schema:1,attemptedAt:now,lastSuccessfulAt:prior?.lastSuccessfulAt??null,feedUpdatedAt:prior?.feedUpdatedAt??null,longAt:prior?.longAt??null,longEntries:prior?.longEntries??[],docs:prior?.docs??[],budgetDay:Math.floor(now/DAY),budgetBytes:prior?.budgetDay===Math.floor(now/DAY)?prior.budgetBytes||0:0,status:'unavailable',currentVerified:false,reason:null};
 const docMap=new Map(state.docs.map(d=>[d.url,d]));
 // Daily per-edge-cache bound. Feed itself is always counted; stop downloading at limit.
 let reserved=0;const charge=async(url,max)=>{if(state.budgetBytes+reserved+max>32*MAX_DATA)throw Error('budget');reserved+=max;try{const d=await fetchText(url,fetcher,max);state.budgetBytes+=d.bytes;return d.text}finally{reserved-=max}};
 let high=null,feedFresh=false,longFailed=false,documentFailed=false,newLimit=false,hasInvalid=false;
 const needLong=!state.longAt||now-state.longAt>60*MIN;
 const longPromise=needLong?charge(JMA_EQ_LONG,MAX_DATA).then(s=>parseJmaFeed622(s,now,'long')).catch(()=>null):Promise.resolve(null);
 try{high=parseJmaFeed622(await charge(JMA_EQ_HIGH,MAX_DATA),now,'high');state.feedUpdatedAt=high.updatedAt;
  feedFresh=now-high.updatedAt<=3*MIN;
 }catch{state.reason='高頻度フィード取得失敗・遅延';state.status=state.docs.some(d=>d.row)?'stale':'unavailable';if(needLong)await longPromise;return state;}
 if(needLong){const l=await longPromise;if(l&&now-l.updatedAt<=2*60*MIN){state.longAt=now;state.longEntries=l.entries.slice(0,16)}else longFailed=true}
 const entries=[...new Map([...state.longEntries,...high.entries].map(e=>[e.url,e])).values()].sort((a,b)=>b.publishedAt-a.publishedAt);
 const pending=entries.filter(e=>!docMap.has(e.url));
 if(pending.length>MAX_DOCS)newLimit=true;
 // At most four concurrent immutable documents; only eight new URLs per refresh.
 for(let i=0;i<Math.min(pending.length,MAX_DOCS);i+=4){
  await Promise.all(pending.slice(i,Math.min(i+4,MAX_DOCS)).map(async e=>{
   try{const raw=await charge(e.url,MAX_DATA);let row;try{row=parseJmaBulletin622(raw,e,now)}catch{docMap.set(e.url,{url:e.url,publishedAt:e.publishedAt,row:null,invalid:true});return}docMap.set(e.url,{url:e.url,publishedAt:e.publishedAt,row});}
   catch{documentFailed=true}
  }));
 }
 hasInvalid=entries.some(e=>docMap.get(e.url)?.invalid);
 state.currentVerified=feedFresh&&high.entries.every(e=>docMap.has(e.url)&&!docMap.get(e.url).invalid);
 state.docs=[...docMap.values()].filter(d=>now-d.publishedAt<=7*DAY).sort((a,b)=>b.publishedAt-a.publishedAt).slice(0,60);
 state.status=!feedFresh?'stale':longFailed||documentFailed||hasInvalid||newLimit?'partial':'ok';
 state.reason=[!feedFresh?'公式フィード更新時刻が古い（配信遅延の有無は未確認）':null,longFailed?'長期フィード未取得':null,documentFailed?'電文取得失敗':null,hasInvalid?'電文形式未確認':null,newLimit?'電文の分割取得中':null].filter(Boolean).join('／')||null;
 if(state.currentVerified)state.lastSuccessfulAt=now;
 return state;
}
export function publicJma622(state,now=Date.now()){
 const status=['ok','partial'].includes(state.status)&&now-state.attemptedAt>3*MIN?'stale':state.status;
 const currentVerified=state.currentVerified===true&&['ok','partial'].includes(status);
 return{schema:1,status,reason:state.reason,checkedAt:state.attemptedAt,confirmedAt:state.lastSuccessfulAt,feedUpdatedAt:state.feedUpdatedAt,source:'気象庁防災情報XML（PULL型・公表後の地震情報）',sourceUrl:JMA_EQ_PAGE,eeW:false,currentVerified,events:summarizeJma622(state.docs.map(d=>d.row).filter(Boolean),now,currentVerified)};
}
let current622=null,inFlight622=null;
export async function jmaEarthquakeResponse622(request,{fetcher=fetch,cache=globalThis.caches?.default,clock=Date.now}={}){
 if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{allow:'GET, HEAD'}});
 const now=clock(),key=new Request(new URL('/__cache/jma-earthquake-v623',request.url));
 let prior=current622;
 try{const c=await cache?.match(key);if(c){const s=await c.json();if(s?.schema===1&&Array.isArray(s.docs)&&Number.isFinite(s.attemptedAt)&&(!prior||s.attemptedAt>prior.attemptedAt))prior=s}}
 catch{}
 if(!prior||now-prior.attemptedAt>=MIN){
  if(!inFlight622)inFlight622=(async()=>{const s=await refreshJma622({fetcher,prior,now});current622=s;try{await cache?.put(key,new Response(JSON.stringify(s),{headers:{'content-type':'application/json','cache-control':'public, max-age=86400'}}))}catch{}return s})().finally(()=>{inFlight622=null});
  prior=await inFlight622;
 }
 const d=publicJma622(prior,now);
 return new Response(request.method==='HEAD'?null:JSON.stringify(d),{headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
}
