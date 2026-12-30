// Optional same-origin public update summary. This is not a ranking-data health signal.
const validState=new Set(['running','ready','updating','draining','starting','offline','disabled','quarantined','unknown']);
const stat=v=>validState.has(v)?v:'unknown';
const version=v=>typeof v==='string'&&/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(v)?v:null;
const empty=state=>({state,checkedAt:null,core:{state:'unknown',version:null},board:{state:'unknown'}});
export function compactUpdateStatus693(raw,now=Date.now(),alreadyPublic=false){
 if(alreadyPublic&&raw?.state==='unsupported')return empty('unsupported');
 if(alreadyPublic&&raw?.state==='stale')return empty('stale');
 if(!raw||(!alreadyPublic&&raw.schema!==1)||raw.state!=='ready')return empty('unknown');
 const stamp=raw.checkedAt;
 if(!Number.isSafeInteger(stamp)||stamp<=0||stamp>now+5000)return empty('unknown');
 if(now-stamp>120000)return empty('stale');
 const board=stat(raw.board?.state),core=stat(raw.core?.state);
 return {state:'ready',checkedAt:stamp,core:{state:core,version:version(alreadyPublic?raw.core?.version:raw.core?.activeVersion)},board:{state:['ready','running'].includes(board)&&!alreadyPublic&&raw.board?.externalOpen!==true?'starting':board}};
}
export async function fetchUpdateStatus693(fetcher,now=Date.now()){
 try{
  const response=await fetcher('https://kane-nao.tail7d733c.ts.net/api/update-service-status',{method:'GET',headers:{accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(2000)});
  if(response.status===404){await response.body?.cancel();return empty('unsupported')}
  if(!response.ok||!response.body||!/^application\/json\b/i.test(response.headers.get('content-type')||'')||Number(response.headers.get('content-length')||0)>4096){await response.body?.cancel();return empty('unknown')}
  const reader=response.body.getReader(),decoder=new TextDecoder();let bytes=0,text='';
  try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>4096){await reader.cancel();return empty('unknown')};text+=decoder.decode(value,{stream:true})}text+=decoder.decode();return compactUpdateStatus693(JSON.parse(text),now)}finally{reader.releaseLock()}
 }catch{return empty('unknown')}
}
