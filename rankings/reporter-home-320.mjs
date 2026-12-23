// Authenticated storage relay. No credentials, raw chat, audio or images are
// transmitted to this route; it receives only the existing reportStore payloads.
export const reporterPath320='/api/internal/reporter-store-320';
export const reporterDomain320='kanachin:report-store:v1:';
export const reporterActions320=new Set(['read','reserve','save','approve','remove','device-reset','device-check','device-pending','device-publish']);
export async function reporterSignature320(secret,body,at,nonce){
 if(typeof secret!=='string'||secret.length<16)throw Error('home reporter configuration');
 const enc=new TextEncoder(),key=await crypto.subtle.importKey('raw',enc.encode(reporterDomain320+secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(at+'\n'+nonce+'\n'+body))),v=>v.toString(16).padStart(2,'0')).join('');
}
export async function relayReporter320(origin,secret,action,payload,fetcher=fetch){
 if(!reporterActions320.has(action))throw Error('report action');
 const body=JSON.stringify({action,payload}),at=String(Date.now()),nonce=crypto.randomUUID();
 if(new TextEncoder().encode(body).length>65536)throw Error('report request size');
 const signature=await reporterSignature320(secret,body,at,nonce);
 const res=await fetcher(origin+reporterPath320,{method:'POST',headers:{'content-type':'application/json','x-report-time':at,'x-report-nonce':nonce,'x-report-signature':signature},body,redirect:'error',signal:AbortSignal.timeout(8000)});
 if(!res.ok)throw Error('home reporter unavailable');
 const data=await res.json();
 if(action==='read'?!Array.isArray(data):!data||typeof data!=='object'||Array.isArray(data))throw Error('home reporter response');
 return data;
}
