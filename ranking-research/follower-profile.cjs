'use strict';
// Public profile rendered-text adapter. No undocumented API or authentication.
// readProfile must be a permitted reader, return the final URL and visible main
// profile lines only (not HTML scripts, chat, sidebar or user biographies).
const MIN=60000, HOUR=60*MIN;
const safeId=id=>typeof id==='string'&&/^[1-9]\d{0,15}$/.test(id);
const safeSlug=s=>typeof s==='string'&&/^[a-z0-9_-]{1,25}$/.test(s);
function targetFor(account){
 if(!account||!safeId(account.id))return null;
 if(account.platform==='niconico')return 'https://www.nicovideo.jp/user/'+account.id;
 if(account.platform==='kick'&&safeSlug(account.slug))return 'https://kick.com/'+account.slug+'/about';
 return null;
}
function exactInteger(value){
 if(typeof value!=='string'||!/^(?:0|[1-9]\d*|[1-9]\d{0,2}(?:,\d{3})+)$/.test(value))return null;
 const n=Number(value.replace(/,/g,''));return Number.isSafeInteger(n)?n:null;
}
function parseProfile(account,response,now){
 const expected=targetFor(account);
 if(!expected||!response||response.url!==expected||response.status!==200||!Number.isSafeInteger(now)||now<0)return null;
 // Kick slugs can change or be reassigned; identity must be checked against a
 // documented broadcaster user ID by the trusted reader, never guessed from slug.
 if(account.platform==='kick'&&response.verifiedBroadcasterId!==account.id)return null;
 if(!Array.isArray(response.profileLines)||response.profileLines.length>30||response.profileLines.some(s=>typeof s!=='string'||s.length>200))return null;
 const matches=[];
 for(const raw of response.profileLines){
  const line=raw.trim();
  const re=account.platform==='kick'?/^([0-9,]+)\s+followers$/i:/^(?:フォロワー(?:数)?\s*[:：]?\s*([0-9,]+)\s*人?|([0-9,]+)\s*人?\s*の?フォロワー)$/;
  const match=re.exec(line);if(match){const n=exactInteger(match[1]||match[2]);if(n===null)return null;matches.push(n);}
 }
 if(!matches.length||new Set(matches).size!==1)return null;
 // A reader may explicitly report an abbreviated count; do not turn it into an exact integer.
 if(response.approximate===true)return null;
 return {platform:account.platform,id:account.id,count:matches[0],at:now,source:'official-page'};
}
function createProfileCollector({readProfile,archive,clock=Date.now,interval=HOUR,spacing=3000,timeout=10000}={}){
 if(typeof readProfile!=='function'||!archive||typeof archive.observe!=='function'||typeof archive.flush!=='function'||!Number.isSafeInteger(interval)||interval<MIN||!Number.isSafeInteger(spacing)||spacing<1000||!Number.isSafeInteger(timeout)||timeout<1000)throw Error('invalid collector options');
 const attempts=new Map(),pauses=new Map();let busy=false,next=0;
 async function tick(accounts){
  const now=clock();if(busy||now<next)return {status:'busy-or-paced'};
  if(!Array.isArray(accounts)||accounts.length>5000)throw Error('invalid accounts');
  // Rotate naturally: oldest attempted first, including failed lookups.
  const candidates=accounts.filter(a=>targetFor(a)&&now>=(pauses.get(a.platform)||0)&&now-(attempts.get(a.platform+':'+a.id)??-Infinity)>=interval).sort((a,b)=>(attempts.get(a.platform+':'+a.id)??-Infinity)-(attempts.get(b.platform+':'+b.id)??-Infinity)||0);
  const a=candidates[0];if(!a)return {status:'idle'};
  const key=a.platform+':'+a.id;busy=true;attempts.set(key,now);while(attempts.size>5000)attempts.delete(attempts.keys().next().value);
  try{
   const response=await readProfile(targetFor(a),{signal:AbortSignal.timeout(timeout),account:{...a}});
   if([401,403,429,503].includes(response?.status)){pauses.set(a.platform,clock()+15*MIN);return {status:'paused',platform:a.platform};}
   const value=parseProfile(a,response,clock());
   if(!value)return {status:'unavailable',platform:a.platform};
   if(!archive.observe(value))return {status:'not-recorded',platform:a.platform};
   archive.flush();return {status:'saved',platform:a.platform};
  }catch{return {status:'failed',platform:a.platform};}
  finally{next=clock()+spacing;busy=false;}
 }
 return {tick};
}
module.exports={targetFor,parseProfile,createProfileCollector};
