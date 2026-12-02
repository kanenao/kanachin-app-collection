'use strict';
// Private, local moderation. No publishing endpoint or network access.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const LIMIT=4*1024*1024,TTL=300000;
const clean=(v,n)=>typeof v==='string'&&v.trim()&&v.length<=n&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069<>]/u.test(v)?v.trim():null;
const stamp=v=>Number.isSafeInteger(v)&&v>=0;
function readJson(file,fallback){
 let fd;try{fd=fs.openSync(file,'r');const st=fs.fstatSync(fd);if(!st.isFile()||st.size>LIMIT)throw Error('invalid file size');const b=Buffer.alloc(st.size);let n=0;while(n<b.length){const k=fs.readSync(fd,b,n,b.length-n,null);if(!k)throw Error('truncated file');n+=k;}return JSON.parse(b.toString('utf8'));}
 catch(e){if(e.code==='ENOENT'&&fallback!==undefined)return fallback;throw e;}finally{if(fd!==undefined)fs.closeSync(fd);}
}
function atomicJson(file,data){
 const raw=JSON.stringify(data,null,2)+'\n';if(Buffer.byteLength(raw)>LIMIT)throw Error('review store limit');
 const tmp=file+'.'+crypto.randomBytes(8).toString('hex')+'.tmp';
 try{fs.writeFileSync(tmp,raw,{flag:'wx',mode:0o600});fs.renameSync(tmp,file);}finally{try{fs.unlinkSync(tmp);}catch{}}
}
function normalizeDraft(d,now){
 if(!d||d.kind!=='ai-draft'||d.publication!=='review-required'||!['nico','kick'].includes(d.platform)||!['metadata-only','content-excerpt'].includes(d.scope)||!stamp(d.startedAt)||!stamp(d.observedAt)||!stamp(d.generatedAt)||d.startedAt>d.observedAt||d.observedAt>d.generatedAt||d.generatedAt>now||now-d.observedAt>TTL)return null;
 const id=d.id;if(typeof id!=='string'||!(d.platform==='nico'?/^lv\d{5,15}$/:/^[a-z0-9_-]{1,40}$/).test(id)||d.key!==d.platform+'|'+id+'|'+d.startedAt)return null;
 const title=clean(d.title,250),summary=clean(d.summary,240),reason=clean(d.reason,180),model=clean(d.model,80);
 if(!title||!summary||!reason||!model||!Array.isArray(d.references)||d.references.length<1||d.references.length>8)return null;
 const refs=d.references.map(r=>({field:clean(r?.field,40),source:clean(r?.source,100)}));if(refs.some(r=>!r.field||!r.source)||new Set(refs.map(r=>r.field)).size!==refs.length)return null;
 const payload={key:d.key,platform:d.platform,id,title,summary,reason,model,scope:d.scope,startedAt:d.startedAt,observedAt:d.observedAt,generatedAt:d.generatedAt,references:refs,source:d.platform==='nico'?'https://live.nicovideo.jp/watch/'+id:'https://kick.com/'+id};
 return {...payload,reviewId:crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex')};
}
function readDrafts(dir,now=Date.now()){
 const view=readJson(path.join(dir,'live-ai-drafts.json'),null);
 if(!view||view.schema!==1||view.publication!=='review-required'||view.sourceStatus!=='ok'||!stamp(view.checkedAt)||view.checkedAt>now||now-view.checkedAt>90000||!Array.isArray(view.drafts)||view.drafts.length>150)return [];
 const rows=view.drafts.map(d=>normalizeDraft(d,now)).filter(Boolean),counts=new Map();
 for(const r of rows)counts.set(r.key,(counts.get(r.key)||0)+1);
 return rows.filter(r=>counts.get(r.key)===1);
}
function review(dir,id,decision,{now=Date.now(),summary=null}={}){
 if(!/^[a-f0-9]{64}$/.test(id||'')||!['approve','reject','revoke'].includes(decision))throw Error('invalid review request');
 const file=path.join(dir,'live-ai-review.json'),lock=file+'.lock';
 const fd=fs.openSync(lock,'wx',0o600);
 try{
  const state=readJson(file,{schema:1,records:[]});
  if(state.schema!==1||!Array.isArray(state.records)||state.records.length>2000)throw Error('invalid review store');
  const old=state.records.find(r=>r.reviewId===id);
  if(decision==='revoke'){if(!old||old.decision!=='approve')throw Error('no approved record');old.decision='revoke';old.reviewedAt=now;}
  else{
   if(old)throw Error('already reviewed');
   const draft=readDrafts(dir,now).find(r=>r.reviewId===id);
   if(!draft)throw Error('draft changed, expired or unavailable');
   const corrected=summary===null?draft.summary:clean(summary,240);if(!corrected||decision==='reject'&&summary!==null)throw Error('invalid correction');
   if(state.records.length>=2000)throw Error('review store full; archive locally');
   state.records.push({...draft,summary:corrected,corrected:summary!==null,decision,reviewedAt:now,publication:'private-reviewed'});
  }
  atomicJson(file,state);return {reviewId:id,decision,publication:'private-reviewed'};
 }finally{fs.closeSync(fd);fs.unlinkSync(lock);}
}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function renderReview(dir,now=Date.now()){
 const rows=readDrafts(dir,now);
 const state=readJson(path.join(dir,'live-ai-review.json'),{schema:1,records:[]});
 if(state.schema!==1||!Array.isArray(state.records))throw Error('invalid review store');
 const reviewed=new Set(state.records.map(r=>r.reviewId));
 const cards=rows.filter(r=>!reviewed.has(r.reviewId)).map(r=>'<article><small>'+esc(r.platform)+' ／ '+esc(r.scope==='metadata-only'?'タイトル・数値のみ':'観測抜粋あり')+' ／ '+esc(new Date(r.observedAt).toISOString())+'</small><h2>'+esc(r.title)+'</h2><p>'+esc(r.summary)+'</p><p>評価理由：'+esc(r.reason)+'</p><p>出典：'+r.references.map(v=>esc(v.field+' — '+v.source)).join('、')+'</p><p><a href="'+esc(r.source)+'" rel="noreferrer">元番組</a></p><small>レビューID</small><code>'+esc(r.reviewId)+'</code></article>').join('');
 const history=state.records.slice(-100).reverse().map(r=>'<li>'+esc(r.decision)+' ／ '+esc(r.title)+' ／ '+esc(r.reviewId)+'</li>').join('');
 return '<!doctype html><html lang="ja"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><meta name="viewport" content="width=device-width,initial-scale=1"><title>LIVE AI NEWS 管理者レビュー</title><style>body{font:15px/1.6 system-ui,sans-serif;background:#f1f5f9;color:#182b42;margin:16px auto;padding:12px;max-width:920px}article{background:#fff;border:1px solid #c7d8e8;border-radius:8px;padding:12px;margin:10px 0}h2{font-size:17px}code,li{overflow-wrap:anywhere}small{color:#425a74}</style><h1>LIVE AI NEWS 管理者レビュー</h1><p>非公開・手動確認用。承認しても公開されません。元番組と照合してください。</p><h2>確認待ち</h2>'+(cards||'<p>新しい確認待ち記事はありません。</p>')+'<h2>レビュー履歴（直近100件）</h2><ul>'+history+'</ul></html>';
}
function main(args=process.argv.slice(2),env=process.env){
 const dir=env.LIVE_AI_PRIVATE_DIR;if(!dir)throw Error('LIVE_AI_PRIVATE_DIR required');
 const [cmd,id,summary]=args;
 if(cmd==='preview'){const file=path.join(dir,'live-ai-review.html');fs.writeFileSync(file,renderReview(dir),{mode:0o600});console.log(file);return;}
 if(cmd==='list'){console.log(JSON.stringify(readDrafts(dir),null,2));return;}
 if(['approve','reject','revoke'].includes(cmd)){console.log(JSON.stringify(review(dir,id,cmd,{summary:summary??null})));return;}
 throw Error('Use preview | list | approve ID [corrected summary] | reject ID | revoke ID');
}
if(require.main===module)try{main();}catch(e){console.error('AI review:',e.message);process.exitCode=1;}
module.exports={normalizeDraft,readDrafts,review,renderReview};
