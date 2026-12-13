'use strict';
// Explicit human review export. No network requests, no automatic publication.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {AXES,scoreReferences}=require('./live-ai-analysis.cjs');
const {validateJournalism}=require('./live-ai-journalism.cjs');
const TTL=300000,VIEW_TTL=90000,MAX_ROWS=150,MAX_BYTES=8*1024*1024;
const int=Number.isSafeInteger;
const clean=(v,max)=>typeof v==='string'&&v.trim()&&v.length<=max&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069<>]/u.test(v)?v.trim():null;
const fresh=(at,now,ttl)=>int(at)&&at<=now&&now-at<ttl;
const validId=(p,id)=>typeof id==='string'&&(p==='nico'?/^lv\d{5,15}$/.test(id):p==='kick'&&/^[a-z0-9_-]{1,40}$/.test(id));
function eligibleDraft(d,model,now){
 if(d?.schema!==1||d.kind!=='ai-draft'||d.publication!=='review-required'||d.model!==model||!clean(model,80)||!validId(d.platform,d.id)||!int(d.startedAt)||d.startedAt<0||d.startedAt>d.observedAt||d.key!==d.platform+'|'+d.id+'|'+d.startedAt||!fresh(d.observedAt,now,TTL)||!fresh(d.generatedAt,now,TTL)||d.generatedAt<d.observedAt||!['metadata-only','content-excerpt'].includes(d.scope)||!clean(d.title,250)||!clean(d.summary,240)||!clean(d.reason,180)||!d.scores||Object.keys(d.scores).length!==Object.keys(AXES).length||!Array.isArray(d.coverage)||!d.coverage.length)return null;
 const coverage=Object.keys(AXES).filter(k=>d.scores[k]!==null),scores={};
 if(coverage.join(',')!==d.coverage.join(',')||d.scope==='metadata-only'&&coverage.some(k=>['content','interaction','change'].includes(k)))return null;
 for(const [k,max] of Object.entries(AXES)){const v=d.scores[k];if(v!==null&&(!int(v)||v<0||v>max))return null;scores[k]=v;}
 const points=coverage.reduce((n,k)=>n+scores[k],0),maxPoints=coverage.reduce((n,k)=>n+AXES[k],0);
 if(d.points!==points||d.maxPoints!==maxPoints||!Array.isArray(d.references)||!d.references.length||d.references.length>8)return null;
 const fields=['title','viewers','realViewers','powerViewers','visitors','commentDelta','commentCount30s','viewerDelta','giftDelta','adDelta','activeUsers','excerpt'],references=d.references.map(r=>({field:r?.field,source:clean(r?.source,100)}));
 if(references.some(r=>!fields.includes(r.field)||['commentCount30s','realViewers','powerViewers'].includes(r.field)&&d.platform!=='kick'||!r.source||r.field==='excerpt'&&d.scope!=='content-excerpt')||new Set(references.map(r=>r.field)).size!==references.length)return null;
 const observations=d.observations;
 if(!observations||typeof observations!=='object'||Array.isArray(observations))return null;
 const numericFields=['viewers','realViewers','powerViewers','visitors','commentDelta','commentCount30s','viewerDelta','giftDelta','adDelta','activeUsers'];
 for(const ref of references)if(numericFields.includes(ref.field)){const v=observations[ref.field];if(!int(v)||(ref.field!=='viewerDelta'&&v<0))return null;}
 const pair=references.filter(r=>['realViewers','powerViewers'].includes(r.field));
 if(pair.length||Object.hasOwn(observations,'realViewers')||Object.hasOwn(observations,'powerViewers')){
  if(d.platform!=='kick'||pair.length!==2||!int(observations.realViewers)||!int(observations.powerViewers)||observations.powerViewers<0||observations.realViewers<observations.powerViewers)return null;
  if(Object.hasOwn(observations,'viewers')&&(!int(observations.viewers)||observations.viewers<observations.realViewers))return null;
 }
 if(!scoreReferences(scores,references.map(r=>r.field),d.platform,observations))return null;
 const journalism=d.journalism==null?null:validateJournalism(d.journalism,d.observedAt);if(d.journalism!=null&&!journalism)return null;if(journalism&&Object.values(journalism.intervals).some(v=>v.from<d.startedAt))return null;
 return {schema:1,kind:'ai-draft',publication:'review-required',...(journalism?{journalism}:{}),observations:Object.fromEntries(numericFields.filter(k=>Object.hasOwn(observations,k)).map(k=>[k,observations[k]])),platform:d.platform,id:d.id,key:d.key,startedAt:d.startedAt,observedAt:d.observedAt,generatedAt:d.generatedAt,model,scope:d.scope,title:clean(d.title,250),summary:clean(d.summary,240),reason:clean(d.reason,180),scores,coverage,points,maxPoints,references};
}
function reviewCandidates(view,now=Date.now()){
 if(view?.schema!==1||view.publication!=='review-required'||view.sourceStatus!=='ok'||!fresh(view.checkedAt,now,VIEW_TTL)||!fresh(view.lastGood,now,VIEW_TTL)||!clean(view.model,80)||!Array.isArray(view.drafts)||view.drafts.length>MAX_ROWS)return [];
 const valid=view.drafts.map(d=>eligibleDraft(d,view.model,now)).filter(Boolean),counts=new Map();
 for(const d of valid){const id=d.platform+'|'+d.id;counts.set(id,(counts.get(id)||0)+1);}
 return valid.filter(d=>counts.get(d.platform+'|'+d.id)===1).map(d=>({digest:crypto.createHash('sha256').update(JSON.stringify(d)).digest('hex'),...d}));
}
function exportApproved(view,approval,now=Date.now()){
 const candidates=reviewCandidates(view,now),approved=new Map();
 if(approval?.schema===1&&Array.isArray(approval.approvals)&&approval.approvals.length<=MAX_ROWS){
  for(const a of approval.approvals){if(!/^[a-f0-9]{64}$/.test(a?.digest||'')||!fresh(a.approvedAt,now,TTL)||approved.has(a.digest))continue;approved.set(a.digest,a.approvedAt);}
 }
 const rows=candidates.filter(d=>approved.has(d.digest)&&approved.get(d.digest)>=d.generatedAt).map(({digest,...d})=>({...d,approvedAt:approved.get(digest),expiresAt:d.observedAt+TTL}));
 return {schema:1,publication:'human-reviewed',generatedAt:now,expiresAt:rows.length?Math.min(...rows.map(r=>r.expiresAt),view.checkedAt+VIEW_TTL,view.lastGood+VIEW_TTL):now,rows};
}
function readJson(file){const st=fs.statSync(file);if(!st.isFile()||st.size>MAX_BYTES)throw Error('Invalid or oversized JSON file');return JSON.parse(fs.readFileSync(file,'utf8'));}
function writeJson(file,obj){const tmp=file+'.'+process.pid+'.tmp';try{fs.writeFileSync(tmp,JSON.stringify(obj,null,2)+'\n',{flag:'wx',mode:0o600});fs.renameSync(tmp,file);}finally{try{fs.unlinkSync(tmp);}catch{}}}
const PUBLISH_URL='https://kanachin-app-collection.kanenao0224.workers.dev/api/live-ai-reviewed';
async function publishApproved(view,approval,{token,fetcher=globalThis.fetch,clock=Date.now,clear=false}={}){
 if(typeof token!=='string'||!/^[A-Za-z0-9_-]{32,128}$/.test(token))throw Error('Set LIVE_AI_PUBLISH_TOKEN');
 const now=clock(),doc=clear?{schema:1,publication:'human-reviewed',generatedAt:now,expiresAt:now,rows:[]}:exportApproved(view,approval,now);
 if(!clear&&(!doc.rows.length||doc.expiresAt<=now))return {status:'no-current-approvals',rows:0};
 // Never send private draft files, raw excerpts, approval digests or tokens in URLs.
 let res;try{res=await fetcher(PUBLISH_URL,{method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(doc)});}catch{return {status:'unavailable',rows:0};}
 if(res.status!==200)return {status:res.status===409?'older-or-duplicate':res.status===401?'unauthorized':res.status===404?'disabled':'unavailable',rows:0};
 try{const raw=await res.text();if(raw.length>4096)return {status:'invalid-response',rows:0};const result=JSON.parse(raw);if(result.status!=='accepted'||result.rows!==doc.rows.length)return {status:'invalid-response',rows:0};return {status:'accepted',rows:result.rows};}catch{return {status:'invalid-response',rows:0};}
}
async function main(args=process.argv.slice(2),env=process.env){
 const dir=env.LIVE_AI_PRIVATE_DIR;if(!dir)throw Error('Set LIVE_AI_PRIVATE_DIR');
 const root=path.resolve(dir),draftFile=path.join(root,'live-ai-drafts.json'),reviewFile=path.join(root,'live-ai-approvals.json'),out=path.join(root,'live-ai-approved-export.json'),now=Date.now();
 if(args.length===1&&args[0]==='list'){console.log(JSON.stringify(reviewCandidates(readJson(draftFile),now),null,2));return;}
 if(args.length===2&&args[0]==='approve'&&/^[a-f0-9]{64}$/.test(args[1])){
  if(!reviewCandidates(readJson(draftFile),now).some(d=>d.digest===args[1]))throw Error('Draft expired, changed or invalid');
  let prior={schema:1,approvals:[]};try{prior=readJson(reviewFile);}catch(e){if(e.code!=='ENOENT')throw e;}
  if(prior.schema!==1||!Array.isArray(prior.approvals)||prior.approvals.length>MAX_ROWS)throw Error('Invalid approval file');
  const approvals=prior.approvals.filter(a=>a.digest!==args[1]&&fresh(a.approvedAt,now,TTL)).slice(-(MAX_ROWS-1));approvals.push({digest:args[1],approvedAt:now});writeJson(reviewFile,{schema:1,approvals});console.log('Approved exact draft locally; not published.');return;
 }
 if(args.length===1&&args[0]==='revoke-all'){writeJson(reviewFile,{schema:1,approvals:[]});writeJson(out,{schema:1,publication:'human-reviewed',generatedAt:now,expiresAt:now,rows:[]});console.log('Local approvals cleared.');return;}
 if(args.length===1&&args[0]==='export'){let view=null,approval=null;try{view=readJson(draftFile);approval=readJson(reviewFile);}catch{}const result=exportApproved(view,approval,now);writeJson(out,result);console.log('Local export: '+result.rows.length+' reviewed entries; not published.');return;}
 if(args.length===1&&['publish','unpublish'].includes(args[0])){
  const clear=args[0]==='unpublish';
  let view=null,approval=null;if(!clear){view=readJson(draftFile);approval=readJson(reviewFile);}
  // Unpublish must also clear local approval state so it cannot be republished by mistake.
  if(clear){writeJson(reviewFile,{schema:1,approvals:[]});writeJson(out,{schema:1,publication:'human-reviewed',generatedAt:now,expiresAt:now,rows:[]});}
  const result=await publishApproved(view,approval,{token:env.LIVE_AI_PUBLISH_TOKEN,clear});console.log('Reviewed AI publication: '+result.status+' ('+result.rows+' rows)');if(result.status!=='accepted')process.exitCode=1;return;
 }
 throw Error('Use list, approve <digest>, export, revoke-all, publish, or unpublish');
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={reviewCandidates,exportApproved,publishApproved,main};
