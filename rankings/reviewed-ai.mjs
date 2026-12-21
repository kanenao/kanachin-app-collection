// Opt-in reviewed AI publication. Dedicated singleton table; existing gift tables are untouched.
const AXES={content:25,comments:20,interaction:15,viewers:15,change:15,support:10};
const TTL=300000,MAX=150,MAX_BYTES=1024*1024,integer=Number.isSafeInteger;
const AXIS_NAMES={content:'内容',comments:'コメント',interaction:'交流',viewers:'視聴者',change:'展開',support:'応援'};
// Rebuild the article from validated row fields with the same templates as
// the local exporter. A supplied article that differs in any character is
// rejected, so only the exact human-reviewed text can be published.
function expectedArticle(r,scores,coverage){
 let best=null,bestRatio=-1;
 for(const k of Object.keys(AXES)){if(!coverage.includes(k))continue;const ratio=scores[k]/AXES[k];if(ratio>bestRatio){bestRatio=ratio;best=k;}}
 const scoreLine='評価項目：'+coverage.map(k=>AXIS_NAMES[k]+' '+scores[k]+'/'+AXES[k]).join(' ／ ')+'（合計 '+r.points+'/'+r.maxPoints+'点・参考評価）';
 const scopeLine='資料範囲：'+(r.scope==='content-excerpt'?'許可済み抜粋と取得済み数値':'タイトルと取得済み数値のみ。実際の映像・発言は観測していません')+' ／ 観測 '+new Date(r.observedAt).toISOString();
 return {headline:'番組分析｜'+r.title,lede:r.summary,category:best?AXIS_NAMES[best]:'総合',section:r.platform==='nico'?'ニコニコ生放送':'Kick',paragraphs:[r.summary,r.reason,scoreLine,scopeLine]};
}
const clean=(v,max)=>typeof v==='string'&&v.trim()&&v.length<=max&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069<>]/u.test(v)?v.trim():null;
const idOk=(p,id)=>typeof id==='string'&&(p==='nico'?/^lv\d{5,15}$/.test(id):p==='kick'&&/^[a-z0-9_-]{1,40}$/.test(id));
const fields=['title','viewers','visitors','commentDelta','viewerDelta','giftDelta','adDelta','activeUsers','excerpt'];
const schema='CREATE TABLE IF NOT EXISTS live_ai_reviewed_v1 (id INTEGER PRIMARY KEY CHECK (id=1), generated_at INTEGER NOT NULL, payload TEXT NOT NULL)';
const response=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
const unavailable=()=>({schema:1,status:'unavailable',rows:[]});
export function validateApproved(d,now=Date.now()){
 if(d?.schema!==1||d.publication!=='human-reviewed'||!integer(d.generatedAt)||d.generatedAt>now||now-d.generatedAt>90000||!integer(d.expiresAt)||d.expiresAt<d.generatedAt||d.expiresAt>d.generatedAt+90000||!Array.isArray(d.rows)||d.rows.length>MAX||d.rows.length&&d.expiresAt<=now)return null;
 const seen=new Set(),rows=[];
 for(const r of d.rows){
  if(!r||!idOk(r.platform,r.id)||seen.has(r.platform+'|'+r.id)||!integer(r.startedAt)||r.startedAt<0||r.key!==r.platform+'|'+r.id+'|'+r.startedAt||!integer(r.observedAt)||r.observedAt<r.startedAt||r.observedAt>now||now-r.observedAt>=TTL||!integer(r.generatedAt)||r.generatedAt<r.observedAt||!integer(r.approvedAt)||r.approvedAt<r.generatedAt||r.approvedAt>d.generatedAt||r.expiresAt!==r.observedAt+TTL||d.expiresAt>r.expiresAt||!clean(r.model,80)||!['metadata-only','content-excerpt'].includes(r.scope)||!clean(r.title,250)||!clean(r.summary,240)||!clean(r.reason,180)||!r.scores||Object.keys(r.scores).length!==6||!Array.isArray(r.coverage)||!r.coverage.length)return null;
  const coverage=Object.keys(AXES).filter(k=>r.scores[k]!==null),scores={};if(coverage.join(',')!==r.coverage.join(',')||r.scope==='metadata-only'&&coverage.some(k=>['content','interaction','change'].includes(k)))return null;
  for(const [k,max] of Object.entries(AXES)){const v=r.scores[k];if(v!==null&&(!integer(v)||v<0||v>max))return null;scores[k]=v;}
  const points=coverage.reduce((n,k)=>n+scores[k],0),maxPoints=coverage.reduce((n,k)=>n+AXES[k],0);
  if(r.points!==points||r.maxPoints!==maxPoints||!Array.isArray(r.references)||!r.references.length||r.references.length>8)return null;
  const refs=r.references.map(x=>({field:x?.field,source:clean(x?.source,100)}));if(refs.some(x=>!fields.includes(x.field)||!x.source||x.field==='excerpt'&&r.scope!=='content-excerpt')||new Set(refs.map(x=>x.field)).size!==refs.length)return null;
  let article=null;
  if(r.article!==undefined){
   const exp=expectedArticle({platform:r.platform,title:clean(r.title,250),summary:clean(r.summary,240),reason:clean(r.reason,180),scope:r.scope,observedAt:r.observedAt,points,maxPoints},scores,coverage);
   const a=r.article;
   if(!a||typeof a!=='object'||a.headline!==exp.headline||a.lede!==exp.lede||a.category!==exp.category||a.section!==exp.section||!Array.isArray(a.paragraphs)||a.paragraphs.length!==exp.paragraphs.length||a.paragraphs.some((x,i)=>x!==exp.paragraphs[i]))return null;
   article=exp;
  }
  seen.add(r.platform+'|'+r.id);rows.push({platform:r.platform,id:r.id,key:r.key,startedAt:r.startedAt,observedAt:r.observedAt,generatedAt:r.generatedAt,approvedAt:r.approvedAt,expiresAt:r.expiresAt,model:r.model,scope:r.scope,title:clean(r.title,250),summary:clean(r.summary,240),reason:clean(r.reason,180),scores,coverage,points,maxPoints,references:refs,...(article?{article}:{})});
 }
 return {schema:1,publication:'human-reviewed',generatedAt:d.generatedAt,expiresAt:d.expiresAt,rows};
}
export function matchLiveSessions(doc,frames,now=Date.now()){
 if(!doc||doc.expiresAt<=now)return [];
 const active=new Map(),duplicates=new Set();
 for(const p of ['nico','kick']){const f=frames?.[p],at=Date.parse(f?.fetchedAt);if(f?.home!==true||f.status!=='ok'||f.stale!==false||!Number.isFinite(at)||at>now+30000||now-at>90000||!Array.isArray(f.entries)||f.entries.length>150)continue;
  for(const r of f.entries){if(!idOk(p,r?.id))continue;const key=p+'|'+r.id;if(active.has(key))duplicates.add(key);active.set(key,typeof r.startedAt==='number'?r.startedAt:Date.parse(r.startedAt));}}
 return doc.rows.filter(r=>!duplicates.has(r.platform+'|'+r.id)&&active.get(r.platform+'|'+r.id)===r.startedAt&&r.expiresAt>now);
}
async function auth(request,token){
 const h=request.headers.get('authorization')||'';if(h.length>160||!h.startsWith('Bearer '))return false;
 const a=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(h.slice(7))),b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));let diff=0;for(let i=0;i<32;i++)diff|=new Uint8Array(a)[i]^new Uint8Array(b)[i];return diff===0;
}
async function readBounded(request){
 if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||'')||!request.body)throw Error('json required');
 const length=Number(request.headers.get('content-length')||0);if(!Number.isFinite(length)||length<0||length>MAX_BYTES)throw Error('limit');
 const rd=request.body.getReader(),decoder=new TextDecoder();let bytes=0,s='';try{for(;;){const {done,value}=await rd.read();if(done)break;bytes+=value.byteLength;if(bytes>MAX_BYTES)throw Error('limit');s+=decoder.decode(value,{stream:true});}s+=decoder.decode();return JSON.parse(s);}finally{await rd.cancel().catch(()=>{});}
}
export async function reviewedAiRoute(request,env,{readFrames,clock=Date.now}={}){
 const token=env.LIVE_AI_PUBLISH_TOKEN,db=env.KICK_GIFT_DB;
 if(env.LIVE_AI_PUBLIC_ENABLED!=='1'||typeof token!=='string'||!/^[A-Za-z0-9_-]{32,128}$/.test(token)||!db)return response(unavailable(),request.method==='GET'?200:404);
 if(request.method==='POST'){
  if(!await auth(request,token))return response({status:'unauthorized'},401);
  let raw;try{raw=await readBounded(request);}catch{return response({status:'invalid'},400);}
  const doc=validateApproved(raw,clock());if(!doc)return response({status:'invalid'},400);
  try{await db.prepare(schema).run();const result=await db.prepare('INSERT INTO live_ai_reviewed_v1 (id,generated_at,payload) VALUES (1,?,?) ON CONFLICT(id) DO UPDATE SET generated_at=excluded.generated_at,payload=excluded.payload WHERE excluded.generated_at>live_ai_reviewed_v1.generated_at').bind(doc.generatedAt,JSON.stringify(doc)).run();
   return result.meta?.changes===1?response({status:'accepted',rows:doc.rows.length}):response({status:'older-or-duplicate'},409);
  }catch{return response({status:'unavailable'},503);}
 }
 if(request.method!=='GET')return response({status:'method-not-allowed'},405);
 try{const row=await db.prepare('SELECT payload FROM live_ai_reviewed_v1 WHERE id=1').first(),doc=validateApproved(JSON.parse(row?.payload||'null'),clock());if(!doc||!doc.rows.length||typeof readFrames!=='function')return response(unavailable());
  const frames=await readFrames(),now=clock(),fresh=validateApproved(doc,now);if(!fresh)return response(unavailable());const rows=matchLiveSessions(fresh,frames,now);
  return response({schema:1,status:rows.length?'ok':'unavailable',publication:'human-reviewed',generatedAt:fresh.generatedAt,expiresAt:fresh.expiresAt,rows});
 }catch{return response(unavailable());}
}
