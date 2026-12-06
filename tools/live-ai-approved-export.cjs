'use strict';
// Explicit human review export. No network requests, no automatic publication.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {AXES}=require('./live-ai-analysis.cjs');
const TTL=300000,VIEW_TTL=90000,MAX_ROWS=150,MAX_BYTES=8*1024*1024;
const int=Number.isSafeInteger;
const clean=(v,max)=>typeof v==='string'&&v.trim()&&v.length<=max&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069<>]/u.test(v)?v.trim():null;
const fresh=(at,now,ttl)=>int(at)&&at<=now&&now-at<=ttl;
const validId=(p,id)=>typeof id==='string'&&(p==='nico'?/^lv\d{5,15}$/:p==='kick'&&/^[a-z0-9_-]{1,40}$/.test(id));
function eligibleDraft(d,model,now){
 if(d?.schema!==1||d.kind!=='ai-draft'||d.publication!=='review-required'||d.model!==model||!clean(model,80)||!validId(d.platform,d.id)||!int(d.startedAt)||d.startedAt<0||d.startedAt>d.observedAt||d.key!==d.platform+'|'+d.id+'|'+d.startedAt||!fresh(d.observedAt,now,TTL)||!fresh(d.generatedAt,now,TTL)||d.generatedAt<d.observedAt||!['metadata-only','content-excerpt'].includes(d.scope)||!clean(d.title,250)||!clean(d.summary,240)||!clean(d.reason,180)||!d.scores||Object.keys(d.scores).length!==Object.keys(AXES).length||!Array.isArray(d.coverage)||!d.coverage.length)return null;
 const coverage=Object.keys(AXES).filter(k=>d.scores[k]!==null),scores={};
 if(coverage.join(',')!==d.coverage.join(',')||d.scope==='metadata-only'&&coverage.some(k=>['content','interaction','change'].includes(k)))return null;
 for(const [k,max] of Object.entries(AXES)){const v=d.scores[k];if(v!==null&&(!int(v)||v<0||v>max))return null;scores[k]=v;}
 const points=coverage.reduce((n,k)=>n+scores[k],0),maxPoints=coverage.reduce((n,k)=>n+AXES[k],0);
 if(d.points!==points||d.maxPoints!==maxPoints||!Array.isArray(d.references)||!d.references.length||d.references.length>8)return null;
 const fields=['title','viewers','visitors','commentDelta','viewerDelta','giftDelta','adDelta','activeUsers','excerpt'],references=d.references.map(r=>({field:r?.field,source:clean(r?.source,100)}));
 if(references.some(r=>!fields.includes(r.field)||!r.source||r.field==='excerpt'&&d.scope!=='content-excerpt')||new Set(references.map(r=>r.field)).size!==references.length)return null;
 return {platform:d.platform,id:d.id,key:d.key,startedAt:d.startedAt,observedAt:d.observedAt,generatedAt:d.generatedAt,model,scope:d.scope,title:clean(d.title,250),summary:clean(d.summary,240),reason:clean(d.reason,180),scores,coverage,points,maxPoints,references};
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
 return {schema:1,publication:'human-reviewed',generatedAt:now,expiresAt:rows.length?Math.min(...rows.map(r=>r.expiresAt),now+VIEW_TTL):now,rows};
}
function readJson(file){const st=fs.statSync(file);if(!st.isFile()||st.size>MAX_BYTES)throw Error('Invalid or oversized JSON file');return JSON.parse(fs.readFileSync(file,'utf8'));}
function writeJson(file,obj){const tmp=file+'.'+process.pid+'.tmp';try{fs.writeFileSync(tmp,JSON.stringify(obj,null,2)+'\n',{flag:'wx',mode:0o600});fs.renameSync(tmp,file);}finally{try{fs.unlinkSync(tmp);}catch{}}}
function main(args=process.argv.slice(2),env=process.env){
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
 throw Error('Use list, approve <digest>, export, or revoke-all');
}
if(require.main===module){try{main();}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={reviewCandidates,exportApproved,main};
