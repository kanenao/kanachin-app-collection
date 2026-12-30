// Draft Worker adapter: add to existing cached home status only after migration.
// Fixed allow-listed fields, no internal sequence/hash/error details outside server.
const labels={running:'稼働中',ready:'稼働中',updating:'更新中',draining:'停止準備中',starting:'起動準備中',offline:'停止確認',disabled:'無効',quarantined:'要確認',unknown:'未確認'};
const version=v=>typeof v==='string'&&/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(v)?v:null;
const stat=v=>Object.hasOwn(labels,v)?v:'unknown';
export function publicUpdateStatus(source,now=Date.now()){
 const at=source?.checkedAt;
 if(source?.schema!==1||source.state!=='ready'||!Number.isSafeInteger(at)||at<=0||at>now+5000||now-at>120000)return {state:'unknown',checkedAt:null,core:{state:'unknown',version:null},board:{state:'unknown'}};
 const core=stat(source.core?.state),board=stat(source.board?.state);
 // A board readiness label is never inferred from core health or a pending package.
 return {state:'ready',checkedAt:at,core:{state:core,version:version(source.core?.activeVersion)},board:{state:board==='ready'&&source.board.externalOpen!==true?'starting':board}};
}
export async function readDraftUpdateStatus({enabled,fetcher,now=Date.now()}){
 if(enabled!==true||typeof fetcher!=='function')return publicUpdateStatus(null,now);
 try{
  const r=await fetcher('https://kane-nao.tail7d733c.ts.net/api/update-service-status',{method:'GET',headers:{accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(2000)});
  if(!r.ok||!r.body||!/^application\/json\b/i.test(r.headers.get('content-type')||'')){await r.body?.cancel();return publicUpdateStatus(null,now)}
  const reader=r.body.getReader(),decoder=new TextDecoder();let bytes=0,text='';
  try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>4096){await reader.cancel();throw Error('bound')};text+=decoder.decode(value,{stream:true})}text+=decoder.decode();return publicUpdateStatus(JSON.parse(text),now)}finally{reader.releaseLock()}
 }catch{return publicUpdateStatus(null,now)}
}
export function displayUpdateStatus(data){
 const v=publicUpdateStatus({schema:1,state:data?.state,checkedAt:data?.checkedAt,core:{state:data?.core?.state,activeVersion:data?.core?.version},board:{state:data?.board?.state,externalOpen:data?.board?.state==='ready'}});
 return {core:'ランキング本体：'+labels[v.core.state]+(v.core.version?' v'+v.core.version:''),board:'掲示板：'+labels[v.board.state]};
}
