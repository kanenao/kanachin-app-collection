'use strict';
// Local, private, read-only preview. Never serves or publishes draft data.
const fs=require('node:fs'),path=require('node:path');
const {AXES,rankDrafts,buildArticle,buildEdition}=require('./live-ai-analysis.cjs');
const names={content:'内容',comments:'コメント',interaction:'交流',viewers:'視聴者',change:'展開',support:'応援'};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const validTime=(v,now,age)=>Number.isSafeInteger(v)&&v<=now&&now-v<=age;
const safeId=(p,id)=>typeof id==='string'&&(p==='nico'?/^lv\d{5,15}$/:/^[a-z0-9_-]{1,40}$/).test(id);
function buildPreview(view,now=Date.now(),{autoRefresh=false}={}){
 const fresh=view?.publication==='review-required'&&view.sourceStatus==='ok'&&validTime(view.checkedAt,now,90000)&&validTime(view.lastGood,now,90000);
 const model=typeof view?.model==='string'?view.model:'';
 const drafts=fresh&&Array.isArray(view.drafts)?view.drafts.slice(0,150).filter(d=>d&&['nico','kick'].includes(d.platform)&&safeId(d.platform,d.id)&&typeof d.title==='string'&&typeof d.summary==='string'&&typeof d.reason==='string'&&Array.isArray(d.coverage)&&d.coverage.length&&d.coverage.every(k=>Object.hasOwn(AXES,k))&&d.scores&&d.coverage.every(k=>Number.isSafeInteger(d.scores[k])&&d.scores[k]>=0&&d.scores[k]<=AXES[k])&&d.points===d.coverage.reduce((n,k)=>n+d.scores[k],0)):[]; 
 const time=Number.isFinite(now)?new Date(now).toISOString():'';
 const edition=buildEdition(drafts.map(d=>buildArticle(d,now)).filter(Boolean),now);
 function articleBody(a){
  return a.paragraphs.map(x=>'<p>'+esc(x)+'</p>').join('')+'<p class="muted">'+esc(a.section)+' ／ '+esc(a.category)+' ／ '+(a.scope==='content-excerpt'?'抜粋あり':'タイトル・数値のみ')+' ／ 観測 '+esc(new Date(a.observedAt).toISOString())+' ／ モデル '+esc(a.model||'')+'</p>'+(a.references.length?'<p class="muted">参照：'+a.references.map(r=>esc(r.source)).join('・')+'</p>':'')+'<p><a href="'+esc(a.source)+'" rel="noreferrer noopener">配信を見る</a></p>';
 }
 function newspaper(){
  if(!edition)return '<section class="platform paper" id="paper"><h2>AI新聞</h2><p class="empty">AI新聞に掲載できる新しい分析がありません。</p></section>';
  const lead=edition.lead;
  const rest=edition.articles.slice(1).map((a,i)=>'<details class="paper-item" id="paper-'+(i+1)+'"><summary>'+esc(a.headline)+'</summary>'+articleBody(a)+'</details>').join('');
  const digest='<nav class="digest"><strong>見出し一覧</strong><ol>'+edition.articles.map((a,i)=>'<li><a href="#paper-'+i+'">'+esc(a.headline)+'</a></li>').join('')+'</ol></nav>';
  return '<section class="platform paper" id="paper"><h2>AI新聞｜'+esc(edition.dateLabel)+' <small>'+edition.total+'記事'+edition.sections.map(x=>' ／ '+esc(x.section)+' '+x.count+'件').join('')+'</small></h2><article class="lead" id="paper-0"><div class="label">'+esc(lead.section)+' ／ '+esc(lead.category)+' ／ トップ記事</div><h3 class="lead-headline"><a href="'+esc(lead.source)+'" rel="noreferrer noopener">'+esc(lead.headline)+'</a></h3>'+articleBody(lead)+'</article>'+digest+rest+'<p class="notice">AI新聞は管理者確認前の下書きです。独立取材ではなく、取得済み情報に基づくAI要約です。点数は比較可能な範囲での参考評価であり、全体順位ではありません。</p></section>';
 }
 function panel(platform){
  const groups=new Map();
  for(const d of drafts.filter(x=>x.platform===platform)){const scope=d.scope;if(!['metadata-only','content-excerpt'].includes(scope))continue;const key=d.coverage.join(',')+'|'+scope;if(!groups.has(key))groups.set(key,{coverage:d.coverage,scope});}
  let sections='';
  for(const {coverage,scope} of groups.values()){
   const rows=rankDrafts(drafts.filter(d=>d.scope===scope),{platform,model,coverage,now});
   if(!rows.length)continue;
   sections+='<section class="group"><h3>'+esc(coverage.map(k=>names[k]).join('・'))+' ／ '+(scope==='metadata-only'?'タイトル・数値':'抜粋あり')+' <small>比較可能 '+rows.length+'件</small></h3><ol>'+rows.map(d=>{
    const url=platform==='nico'?'https://live.nicovideo.jp/watch/'+d.id:'https://kick.com/'+d.id;
    return '<li><div class="rank">'+d.aiRank+'</div><div class="main"><a href="'+esc(url)+'" rel="noreferrer noopener">'+esc(d.title)+'</a><p>'+esc(d.summary)+'</p><details><summary>AI評価の根拠・内訳</summary><p>'+esc(d.reason)+'</p><p>'+esc(d.coverage.map(k=>names[k]+' '+d.scores[k]+'/'+AXES[k]).join(' ／ '))+'</p><p>資料範囲：'+(d.scope==='content-excerpt'?'許可済み抜粋':'タイトル・取得数値のみ')+'／観測 '+esc(new Date(d.observedAt).toISOString())+'</p></details></div><div class="score">'+d.points+'<small>/'+d.maxPoints+'</small></div></li>';
   }).join('')+'</ol></section>';
  }
  return '<section class="platform '+platform+'" id="'+platform+'"><h2>'+(platform==='nico'?'ニコニコ生放送':'Kick')+'</h2>'+(sections||'<p class="empty">比較できる新しいAI分析がありません。</p>')+'</section>';
 }
 return '<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+(autoRefresh?'<meta http-equiv="refresh" content="15">':'')+'<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>LIVE AI RANKING｜非公開プレビュー</title><style>*{box-sizing:border-box}body{margin:0;background:#f4f6f9;color:#172437;font:15px/1.55 system-ui,sans-serif}main{max-width:1040px;margin:auto;padding:20px}header,.platform{background:white;border:1px solid #dbe3ed;border-radius:12px;padding:16px;margin-bottom:16px}h1{font-size:24px;margin:0}h2{font-size:19px;margin:0 0 12px;border-left:5px solid #2563ae;padding-left:10px}.kick h2{border-color:#238045}h3{font-size:14px;margin:12px 0 6px}small,.muted,.empty{color:#53657a;font-size:12px}nav{display:flex;gap:12px;flex-wrap:wrap;margin:12px 0}a{color:#1957a3;overflow-wrap:anywhere}ol{list-style:none;padding:0;margin:0}li{display:grid;grid-template-columns:38px minmax(0,1fr) auto;align-items:start;gap:10px;padding:12px 0;border-top:1px solid #e1e6ee}.rank,.score{font-weight:800;font-size:22px;font-variant-numeric:tabular-nums}.score small{font-weight:400}.main>a{font-weight:700}.main p{margin:4px 0}.main details{font-size:12px;color:#53657a}.main summary{cursor:pointer}.notice{background:#fff3dc;padding:10px;border-radius:6px}.paper h2{border-color:#8a6d1d}.paper .lead{border:2px solid #d8c27a;border-radius:10px;padding:12px;margin:10px 0;background:#fffdf4}.lead-headline{font-size:20px;margin:4px 0}.paper-item{border-top:1px solid #e1e6ee;padding:8px 0}.paper-item summary{cursor:pointer;font-weight:700}.digest{margin:10px 0}.label{font-size:11px;font-weight:700;color:#8a6d1d}@media(max-width:480px){main{padding:8px}li{grid-template-columns:28px minmax(0,1fr) auto;gap:6px}.score,.rank{font-size:18px}}</style><main><header><h1>LIVE AI RANKING</h1><p class="notice">管理者用・未承認の参考評価。公開用ではありません。'+(autoRefresh?'15秒ごとに自動更新。端末内のみ。':'静的スナップショット（自動更新なし）。')+'</p><p class="muted">生成時刻：'+esc(time)+' ／ モデル：'+esc(model||'未設定')+' ／ '+(fresh?'取得状態：正常':'取得状態：未取得・期限切れ')+'</p><nav><a href="#paper">AI新聞</a><a href="#nico">ニコニコ</a><a href="#kick">Kick</a></nav><p class="muted">同一サービス・モデル・評価項目のみで比較。未取得は採点せず、全体順位とは区別します。</p></header>'+newspaper()+panel('nico')+panel('kick')+'</main></html>';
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
