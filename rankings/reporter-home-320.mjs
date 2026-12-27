// Authenticated storage relay. No credentials, raw chat, audio or images are
// transmitted to this route; it receives only the existing reportStore payloads.
export const reporterPath320='/api/internal/reporter-store-320';
export const reporterDomain320='kanachin:report-store:v1:';
export const reporterActions320=new Set(['read','reserve','save','approve','remove','article-list','article-remove','authorized-local-import','device-reset','device-status','device-check','device-pending','device-publish']);
export async function reporterSignature320(secret,body,at,nonce){
 if(typeof secret!=='string'||secret.length<16)throw Error('homekey');
 const enc=new TextEncoder(),key=await crypto.subtle.importKey('raw',enc.encode(reporterDomain320+secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(at+'\n'+nonce+'\n'+body))),v=>v.toString(16).padStart(2,'0')).join('');
}
export async function relayReporter320(origin,secret,action,payload,fetcher=fetch){
 if(!reporterActions320.has(action))throw Error('report action');
 const body=JSON.stringify({action,payload}),at=String(Date.now()),nonce=crypto.randomUUID();
 if(new TextEncoder().encode(body).length>65536)throw Error('report request size');
 const signature=await reporterSignature320(secret,body,at,nonce);
 const res=await fetcher(origin+reporterPath320,{method:'POST',headers:{accept:'application/json','content-type':'application/json','x-report-time':at,'x-report-nonce':nonce,'x-report-signature':signature},body,redirect:'manual',signal:AbortSignal.timeout(12000)});
 if(!res.ok)throw Error(res.status===401?'homekey':'storage');
 const data=await res.json();
 if(action==='read'?!Array.isArray(data):!data||typeof data!=='object'||Array.isArray(data))throw Error('home reporter response');
 return data;
}

// A dedicated home link key is used only if the two pre-existing Kick
// credentials differ. The agent receives a sealed, revocable token; it
// never receives the link key itself or access to admin actions.
export const reporterPublic321='/api/reporter-public-321';
const encode321=b=>btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const decode321=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
async function sealKey321(secret){
 if(typeof secret!=='string'||secret.length<12)throw Error('auth');
 return crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',new TextEncoder().encode('kanachin:reporter-agent:v2:'+secret)),'AES-GCM',false,['encrypt','decrypt']);
}
export async function sealAgent321(token,link,secret){
 if(!/^[a-f0-9]{64}$/.test(token)||!/^[a-f0-9]{64}$/.test(link))throw Error('auth');
 const iv=crypto.getRandomValues(new Uint8Array(12)),data=new TextEncoder().encode(token+link),cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},await sealKey321(secret),data);
 return 'v2.'+encode321(iv)+'.'+encode321(new Uint8Array(cipher));
}
export async function openAgent321(value,secret){
 const m=/^v2\.([A-Za-z0-9_-]{16})\.([A-Za-z0-9_-]{192})$/.exec(value||'');if(!m)return null;
 try{const data=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:decode321(m[1])},await sealKey321(secret),decode321(m[2])));
  return /^[a-f0-9]{128}$/.test(data)?{token:data.slice(0,64),link:data.slice(64)}:null;
 }catch{return null;}
}
