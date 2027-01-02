import { createDirectHomeHttp935 } from './tv-shared-chat-direct-http-935.mjs';
import { createRawCollectorProof935 } from './tv-shared-chat-direct-proof-935.mjs';
import { randomBytes,createHmac } from 'node:crypto';
const valid=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
export function makeDirectRuntime935({readRaw,port,committed,env=process.env,fetcher=fetch,clock=Date.now}={}){
 if(!Number.isInteger(port)||port<1024||port>65535||typeof committed!=='function'||typeof readRaw!=='function')throw Error('existing local writer and raw collector required');
 const key=env.TV_CHAT_HOME_LINK_SECRET,enabled=()=>env.RANKING_TV_CHAT_ENABLED==='1'&&env.RANKING_TV_CHAT_DIRECT_ENABLED==='1'&&env.RANKING_TV_CHAT_DIRECT_PAUSED!=='1'&&valid(key)&&key===env.TV_CHAT_HOME_LINK_SECRET&&![env.BOARD_HOME_LINK_SECRET,env.REPORTER_HOME_LINK_SECRET,env.KICK_CLIENT_SECRET].includes(key);
 const proof=createRawCollectorProof935({readRaw,clock});
 async function relay(action,payload){
  if(!enabled()||!committed()||!['health','read','post','report'].includes(action))return null;
  const now=String(clock()),nonce=randomBytes(16).toString('hex'),raw=JSON.stringify({action,payload});
  const sig=createHmac('sha256',key).update('kanachin-tv-home-chat-v1\n'+now+'\n'+nonce+'\n'+raw).digest('hex');
  const res=await fetcher('http://127.0.0.1:'+port+'/api/internal/tv-shared-chat-v1',{method:'POST',headers:{'content-type':'application/json','x-tv-home-time':now,'x-tv-home-nonce':nonce,'x-tv-home-signature':sig},body:raw,redirect:'error',signal:AbortSignal.timeout(5000)});
  if(res.status===429)return {status:'rate-limited'};
  if(res.status!==200||!res.body)return null;let n=0;const chunks=[],reader=res.body.getReader();
  try{for(;;){const {value,done}=await reader.read();if(done)break;n+=value.length;if(n>98304){await reader.cancel();return null;}chunks.push(Buffer.from(value));}return JSON.parse(Buffer.concat(chunks));}finally{reader.releaseLock();}
 }
 return createDirectHomeHttp935({secret:key,enabled,committed,clock,relay,...proof});
}
