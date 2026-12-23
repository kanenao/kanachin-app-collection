// Official public achievement history used by Nico's own user achievement page.
// Only the requested user, event achievement metadata, result and date are retained.
const validUser=id=>typeof id==='string'&&/^u[1-9]\d{0,14}$/.test(id);
const validPage=page=>Number.isSafeInteger(page)&&page>=1&&page<=1000;
const num=n=>Number.isSafeInteger(n)&&n>=0;
const safeText=(v,n)=>typeof v==='string'&&!/[\u0000-\u001f\u007f<>]|https?:\/\//i.test(v)?v.trim().slice(0,n):'';
export const validAchievementUser321=validUser;
export const validAchievementPage321=validPage;
function officialLink321(v){
 if(typeof v!=='string'||v.length>400)return null;
 if(/^https:\/\/blog\.nicovideo\.jp\/niconews\/\d{1,12}(?:\.html)?$/.test(v)||/^https:\/\/live\.nicovideo\.jp\/watch\/lv\d{5,15}$/.test(v)||/^https:\/\/koken\.nicovideo\.jp\/campaign\/event\/[a-z0-9_-]{2,110}$/.test(v))return v;
 return null;
}
function rank321(v){if(typeof v!=='string'||!/^\s*[1-9]\d{0,6}(?:,\d{3})*位\s*$/.test(v))return null;const n=Number(v.replace(/[,位\s]/g,''));return Number.isSafeInteger(n)&&n>0&&n<=1000000?n:null;}
function threshold321(key,title){const k=/_score_(\d{1,12})pt_achieve(?:_|$)/.exec(key),t=/スコア\s*([\d,]+)\s*(?:達成|スピードランキング)/.exec(title);if(!k||!t)return null;const n=Number(k[1]),display=Number(t[1].replaceAll(',',''));return num(n)&&n>0&&n===display?n:null;}
export function parseNicoAchievements321(raw,id,page,now=Date.now()){
 if(!validUser(id)||!validPage(page))return null;
 const d=raw?.data,a=d?.user_achieved_histories,total=d?.total_count;
 if(raw?.meta?.status!==200||!Array.isArray(a)||a.length>100||!num(total)||total>100000||a.length>total||(page-1)*100>=total&&a.length>0)return null;
 // A whole page with any foreign/missing user identity is invalid.
 if(a.some(r=>String(r?.user_id??'')!==id.slice(1)))return null;
 const rows=[],seen=new Set();
 for(const r of a){
  const x=r.achievement,groups=x?.group_keys;if(!Array.isArray(groups)||!groups.includes('event_group'))continue;
  const key=x.key,title=safeText(x.name,240),recordId=String(r.id??''),at=Date.parse(r.achieved_at);
  if(typeof key!=='string'||!/^[a-zA-Z0-9_-]{1,180}$/.test(key)||!title||!/^\d{1,16}$/.test(recordId)||seen.has(recordId)||!Number.isFinite(at)||at<=0||at>now+86400000)continue;
  seen.add(recordId);const rank=rank321(r.result_value),threshold=threshold321(key,title);
  const category=title.includes('スピードランキング')?'speed':title.includes('トップサポーター')?'supporter':threshold!==null?'score':/(?:受賞|入賞)/.test(title)?'rank':/参加/.test(title)?'participation':'other';
  const value=rank!==null?rank+'位':typeof r.result_value==='string'&&/^(?:優勝|準優勝|特別賞|大賞|金賞|銀賞|銅賞|入賞|受賞|達成|ノミネート)$/.test(r.result_value)?r.result_value:null;
  rows.push({id:recordId,key,title,at,category,rank,threshold:category==='speed'||category==='score'?threshold:null,result:value,url:officialLink321(x.related_url)});
 }
 return {status:'ok',user:id,page,rows,rawCount:a.length,officialTotal:total,hasNext:page*100<total,checkedAt:now,source:'ニコニコ公式ユーザー実績',sourceUrl:'https://www.nicovideo.jp/user/'+id.slice(1)+'/achievement',order:'achieved_at'};
}
export async function fetchNicoAchievements321(id,page,{fetcher=fetch,now=Date.now()}={}){
 if(!validUser(id)||!validPage(page))return null;
 const url='https://mjk.nicovideo.jp/api/v1/users/'+id.slice(1)+'/achieved_histories?limit=100&page='+page+'&order=achieved_at&additional_fields=content';
 const res=await fetcher(url,{headers:{accept:'application/json','X-Frontend-Id':'6','X-Requested-With':'https://www.nicovideo.jp'},redirect:'error',signal:AbortSignal.timeout(8000)});
 if(!res.ok||!res.body||!/^application\/json/i.test(res.headers.get('content-type')||'')){await res.body?.cancel();return null;}
 const reader=res.body.getReader(),decoder=new TextDecoder();let body='',size=0;try{while(true){const x=await reader.read();if(x.done)break;size+=x.value.byteLength;if(size>2097152){await reader.cancel();return null;}body+=decoder.decode(x.value,{stream:true});}body+=decoder.decode();}finally{reader.releaseLock();}
 return parseNicoAchievements321(JSON.parse(body),id,page,now);
}
const PAGE='nico-achievement-page-321:',RECORD='nico-achievement-record-321:';
export function createHomeAchievements321(db,{fetcher=fetch,clock=Date.now}={}){
 let busy=false,lastRead=0;const pending=new Map(),failed=new Map();
 async function read(id,page){
  if(!validUser(id)||!validPage(page))return {status:'error',rows:[]};
  const now=clock(),key=PAGE+id+':'+page,saved=await db.storage.get(key);
  if(saved?.status==='ok'&&saved.user===id&&now-saved.checkedAt<3600000&&saved.checkedAt<=now)return {...saved,storage:'home'};
  if(pending.has(key))return pending.get(key);
  const unavailable=()=>saved?.status==='ok'&&saved.user===id?{...saved,stale:true,storage:'home'}:{status:'unavailable',user:id,page,rows:[]};
  if(busy||now-(failed.get(key)||0)<60000)return unavailable();
  busy=true;const delay=Math.max(0,1000-(now-lastRead));lastRead=now+delay;
  const job=(async()=>{try{if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
   const d=await fetchNicoAchievements321(id,page,{fetcher,now});if(!d)throw Error('public achievement unavailable');
   await db.tx(async s=>{const records={[key]:d};for(const r of d.rows)records[RECORD+id+':'+r.id]={...r,checkedAt:now};await s.put(records);});return {...d,storage:'home'};
  }catch{failed.set(key,now);return unavailable();}finally{busy=false;pending.delete(key);for(const [k,t] of failed)if(now-t>600000)failed.delete(k);}})();
  pending.set(key,job);return job;
 }
 return {read};
}
