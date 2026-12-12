'use strict';
// Local, private, read-only preview. Never serves or publishes draft data.
const fs=require('node:fs'),path=require('node:path');
const {AXES,rankDrafts}=require('./live-ai-analysis.cjs');
const {reviewCandidates}=require('./live-ai-approved-export.cjs');
const names={content:'内容',comments:'コメント',interaction:'交流',viewers:'視聴者',change:'展開',support:'応援'};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const metricLabels={viewers:'同時視聴者',realViewers:'実質視聴者（推定）',powerViewers:'実力視聴者（推定）',visitors:'来場者',commentDelta:'コメント差分',commentCount30s:'Kickコメント受信数（30秒）',viewerDelta:'視聴者差分',giftDelta:'ギフト差分',adDelta:'ニコニ広告差分',activeUsers:'アクティブ'};
const validTime=(v,now,age)=>Number.isSafeInteger(v)&&v<=now&&now-v<=age;
const safeId=(p,id)=>typeof id==='string'&&(p==='nico'?/^lv\d{5,15}$/:/^[a-z0-9_-]{1,40}$/).test(id);
function editorialReview(view,now){
 const rows=reviewCandidates(view,now).filter(d=>d.journalism?.news||d.journalism?.newspaper).sort((a,b)=>b.points-a.points||b.generatedAt-a.generatedAt||a.key.localeCompare(b.key)),labels={comments:'コメント',audio:'音声',video:'映像',metrics:'集計数値'},metricLabels={viewers:'同時視聴者',realViewers:'実質視聴者（推定）',powerViewers:'実力視聴者（推定）',visitors:'来場者',commentDelta:'コメント差分',commentCount30s:'Kickコメント受信数（30秒）',viewerDelta:'視聴者差分',giftDelta:'ギフト差分',adDelta:'ニコニ広告差分',activeUsers:'アクティブ'},time=v=>new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).format(v)+' JST';
 const section=(title,body)=>'<section class="review-article"><h3>'+esc(title)+'</h3>'+body+'</section>';
 const content=rows.map(d=>{const j=d.journalism,url=d.platform==='nico'?'https://live.nicovideo.jp/watch/'+d.id:'https://kick.com/'+d.id;
 const article=j.newspaper?section('AI新聞・未承認','<h4>'+esc(j.newspaper.headline)+'</h4><p class="review-copy">'+esc(j.newspaper.body)+'</p>'):'';
 const news=j.news?section('AIニュース速報・未承認','<h4>'+esc(j.news.headline)+'</h4><p>'+esc(j.news.body)+'</p><p class="muted">分類：'+esc(j.news.category)+' ／ 根拠：'+esc(j.news.reason)+' ／ 資料：'+esc(j.news.references.map(k=>labels[k]).join('・'))+'</p>'):'';
 const evidence=Object.entries(j.intervals).map(([k,v])=>'<p>'+esc(labels[k]+'：'+time(v.from)+' ～ '+time(v.to))+'</p>').join('');
 const scored=d.coverage.map(k=>k+' '+d.scores[k]+'/'+({content:25,comments:20,interaction:15,viewers:15,change:15,support:10}[k]||0)).join(' ／ ');
 const refs=d.references.map(x=>x.source).join(' ／ ');
 const observed=Object.entries(d.observations||{}).filter(([k,v])=>Object.hasOwn(metricLabels,k)&&Number.isSafeInteger(v)).map(([k,v])=>metricLabels[k]+' '+v.toLocaleString('ja-JP')).join(' ／ ');
 const audit='<p><strong>AI採点根拠：</strong> '+esc(d.coverage.length+'/6軸 ／ 参照資料 '+d.references.length+'件 ／ 数値根拠 '+Object.keys(d.observations||{}).length+'件')+'</p><p><strong>参照元：</strong> '+esc(refs)+'</p><p><strong>取得数値：</strong> '+esc(observed||'該当なし')+'</p><p><strong>採点内訳：</strong> '+esc(scored)+'</p>';
 return '<article class="review-item"><h3><a href="'+esc(url)+'" rel="noreferrer noopener">'+esc(d.title)+'</a> <small>'+esc(d.platform==='nico'?'ニコニコ':'Kick')+'</small></h3><p class="muted">観測：'+esc(time(d.observedAt))+' ／ モデル：'+esc(d.model)+'</p>'+audit+article+news+'<details><summary>観測区間・承認対象</summary>'+evidence+'<p>承認対象のダイジェスト（本文の変更で無効）：</p><code>'+esc(d.digest)+'</code></details></article>';
 }).join('');
 return '<section class="platform" id="editorial-review"><h2>AI新聞・AIニュース速報の確認</h2><p class="muted">公開前の確認用です。ここから自動公開することはありません。観測資料の生データは表示しません。</p>'+(content||'<p class="empty">現在、確認可能な記事下書きはありません。</p>')+'</section>';
}
function buildPreview(view,now=Date.now(),{autoRefresh=false}={}){
 const fresh=view?.publication==='review-required'&&view.sourceStatus==='ok'&&validTime(view.checkedAt,now,90000)&&validTime(view.lastGood,now,90000);
 const model=typeof view?.model==='string'?view.model:'';
 const drafts=fresh&&Array.isArray(view.drafts)?reviewCandidates(view,now).slice(0,150).filter(d=>d&&['nico','kick'].includes(d.platform)&&safeId(d.platform,d.id)&&typeof d.title==='string'&&typeof d.summary==='string'&&typeof d.reason==='string'&&Array.isArray(d.coverage)&&d.coverage.length&&d.coverage.every(k=>Object.hasOwn(AXES,k))&&d.scores&&d.coverage.every(k=>Number.isSafeInteger(d.scores[k])&&d.scores[k]>=0&&d.scores[k]<=AXES[k])&&d.points===d.coverage.reduce((n,k)=>n+d.scores[k],0)):[]; 
 const time=Number.isFinite(now)?new Date(now).toISOString():'';
 function panel(platform){
  const groups=new Map();
  for(const d of drafts.filter(x=>x.platform===platform)){const scope=d.scope;if(!['metadata-only','content-excerpt'].includes(scope))continue;const key=d.coverage.join(',')+'|'+scope;if(!groups.has(key))groups.set(key,{coverage:d.coverage,scope});}
  let sections='';
  for(const {coverage,scope} of groups.values()){
   const rows=rankDrafts(drafts.filter(d=>d.scope===scope),{platform,model,coverage,now});
   if(!rows.length)continue;
   sections+='<section class="group"><h3>'+esc(coverage.map(k=>names[k]).join('・'))+' ／ '+(scope==='metadata-only'?'タイトル・数値':'抜粋あり')+' <small>比較可能 '+rows.length+'件</small></h3><ol>'+rows.map(d=>{
    const url=platform==='nico'?'https://live.nicovideo.jp/watch/'+d.id:'https://kick.com/'+d.id;
    const refs=(d.references||[]).map(x=>x.source).join(' ／ '),observed=Object.entries(d.observations||{}).filter(([k,v])=>Object.hasOwn(metricLabels,k)&&Number.isSafeInteger(v)).map(([k,v])=>metricLabels[k]+' '+v.toLocaleString('ja-JP')).join(' ／ ');
    const audit='<p><strong>AI採点根拠：</strong> '+esc(d.coverage.length+'/6軸 ／ 参照資料 '+(d.references||[]).length+'件 ／ 数値根拠 '+Object.keys(d.observations||{}).length+'件')+'</p><p><strong>参照元：</strong> '+esc(refs||'未取得')+'</p><p><strong>取得数値：</strong> '+esc(observed||'該当なし')+'</p>';
    return '<li><div class="rank">'+d.aiRank+'</div><div class="main"><a href="'+esc(url)+'" rel="noreferrer noopener">'+esc(d.title)+'</a><p>'+esc(d.summary)+'</p><details><summary>AI評価の根拠・内訳</summary><p>'+esc(d.reason)+'</p><p>'+esc(d.coverage.map(k=>names[k]+' '+d.scores[k]+'/'+AXES[k]).join(' ／ '))+'</p>'+audit+'<p>資料範囲：'+(d.scope==='content-excerpt'?'許可済み抜粋':'タイトル・取得数値のみ')+'／観測 '+esc(new Date(d.observedAt).toISOString())+'</p></details></div><div class="score">'+d.points+'<small>/'+d.maxPoints+'</small></div></li>';
   }).join('')+'</ol></section>';
  }
  return '<section class="platform '+platform+'" id="'+platform+'"><h2>'+(platform==='nico'?'ニコニコ生放送':'Kick')+'</h2>'+(sections||'<p class="empty">比較できる新しいAI分析がありません。</p>')+'</section>';
 }
 return '<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+(autoRefresh?'<meta http-equiv="refresh" content="15">':'')+'<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>LIVE AI RANKING｜非公開プレビュー</title><style>*{box-sizing:border-box}body{margin:0;background:#f4f6f9;color:#172437;font:15px/1.55 system-ui,sans-serif}main{max-width:1040px;margin:auto;padding:20px}header,.platform{background:white;border:1px solid #dbe3ed;border-radius:12px;padding:16px;margin-bottom:16px}h1{font-size:24px;margin:0}h2{font-size:19px;margin:0 0 12px;border-left:5px solid #2563ae;padding-left:10px}.kick h2{border-color:#238045}h3{font-size:14px;margin:12px 0 6px}small,.muted,.empty{color:#53657a;font-size:12px}nav{display:flex;gap:12px;flex-wrap:wrap;margin:12px 0}a{color:#1957a3;overflow-wrap:anywhere}ol{list-style:none;padding:0;margin:0}li{display:grid;grid-template-columns:38px minmax(0,1fr) auto;align-items:start;gap:10px;padding:12px 0;border-top:1px solid #e1e6ee}.rank,.score{font-weight:800;font-size:22px;font-variant-numeric:tabular-nums}.score small{font-weight:400}.main>a{font-weight:700}.main p{margin:4px 0}.main details{font-size:12px;color:#53657a}.main summary{cursor:pointer}.notice{background:#fff3dc;padding:10px;border-radius:6px}@media(max-width:480px){main{padding:8px}li{grid-template-columns:28px minmax(0,1fr) auto;gap:6px}.score,.rank{font-size:18px}} .review-item{border:1px solid #dbe3ed;padding:12px;margin:10px 0;border-radius:6px}.review-article{border-left:3px solid #2563ae;padding:4px 10px;margin:10px 0;background:#f8fafc}.review-article h4{font-size:18px;margin:5px 0}.review-copy{white-space:pre-wrap}.review-item code{overflow-wrap:anywhere}.review-item p{overflow-wrap:anywhere}</style><main><header><h1>LIVE AI RANKING</h1><p class="notice">管理者用・未承認の参考評価。公開用ではありません。'+(autoRefresh?'15秒ごとに自動更新。端末内のみ。':'静的スナップショット（自動更新なし）。')+'</p><p class="muted">生成時刻：'+esc(time)+' ／ モデル：'+esc(model||'未設定')+' ／ '+(fresh?'取得状態：正常':'取得状態：未取得・期限切れ')+'</p><nav><a href="#nico">ニコニコ</a><a href="#kick">Kick</a> <a href="#editorial-review">AI記事の確認</a></nav><p class="muted">同一サービス・モデル・評価項目のみで比較。未取得は採点せず、全体順位とは区別します。</p></header>'+panel('nico')+panel('kick')+editorialReview(view,now)+'</main></html>';
}
function main(dir){
 if(!dir)throw Error('Specify the private LIVE_AI_PRIVATE_DIR directory');
 const root=path.resolve(dir),input=path.join(root,'live-ai-drafts.json'),output=path.join(root,'live-ai-preview.html'),tmp=path.join(root,'.live-ai-preview-'+process.pid+'.tmp');
 if(fs.statSync(input).size>8*1024*1024)throw Error('draft file too large');
 const html=buildPreview(JSON.parse(fs.readFileSync(input,'utf8')));
 try{fs.writeFileSync(tmp,html,{flag:'wx',mode:0o600});fs.renameSync(tmp,output);}finally{try{fs.unlinkSync(tmp);}catch{}}
 return output;
}
if(require.main===module){try{console.log(main(process.env.LIVE_AI_PRIVATE_DIR));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={buildPreview,main};
