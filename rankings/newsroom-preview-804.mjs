// Offline review renderer, deliberately not imported by worker.js or any public asset.
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const int=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const date=x=>int(x,1,8640000000000000-32400000)?new Date(x+32400000).toISOString().slice(0,16).replace('T',' ')+' JST':'未取得';
const sourcesOf=(row,at)=>{const e=row.evidence||{};return {
 image:e.imageSource==='official-live-thumbnail'&&int(e.imageAt,Math.max(row.start,at-360000),at),
 chat:['official-kick-webhook-expression-v1','public-comment-expression-sample-v1'].includes(e.commentSource)&&int(e.commentFrom,Math.max(row.start,at-275000),at)&&int(e.commentTo,e.commentFrom,at)&&int(e.commentCount,8,100),
 number:int(e.numericFrom,Math.max(row.start,row.at-600000),row.at-60000)&&e.numericTo===row.at
 };};
const visible=(row,kind,at)=>{
 if(!row||!['nico','kick'].includes(row.p)||!(row.p==='nico'?/^lv\d{5,15}$/:/^[a-z0-9_-]{1,40}$/).test(row.id)||!int(row.start,1,at)||!int(row.at,row.start,at+5000)||at-row.at>420000||typeof row.heading!=='string'||!row.heading.trim()||typeof row.body!=='string'||!row.body.trim())return false;
 const {image,chat,number}=sourcesOf(row,at);
 return kind==='article'?image||chat:kind==='paper'?Number(image)+Number(chat)+Number(number)>=2:row.numericOnly===true?number:image||chat;
};
const lists=(d,kind,key)=>{const seen=new Set();return (Array.isArray(d[key])?d[key]:[]).slice(0,150).filter(r=>{if(!visible(r,kind,d.at))return false;const id=[r.p,r.id,r.start].join('|');if(seen.has(id))return false;seen.add(id);return true;}).sort((a,b)=>b.at-a.at||a.id.localeCompare(b.id));};
export function renderQualityPreview804(d){
 if(d?.mode!=='offline-quality-preview'||!int(d.at,1,8640000000000000-32400000))throw Error('offline fixture required');
 const articles=lists(d,'article','articles'),papers=lists(d,'paper','papers'),flashes=lists(d,'flash','breaking');
 const coverage=d.coverage||{},count=k=>int(coverage[k],0,150)?coverage[k]:'未確認';
 const facts=r=>{const e=r.evidence||{},sources=[],{image,chat,number}=sourcesOf(r,d.at);
  if(image&&!r.numericOnly)sources.push('公式保存静止画 1枚｜'+date(e.imageAt));
  if(chat&&!r.numericOnly)sources.push((e.commentSource==='official-kick-webhook-expression-v1'?'公式受信コメントの匿名集計':'公開コメントの匿名集計')+' '+e.commentCount+'件｜'+date(e.commentFrom)+'〜'+date(e.commentTo));
  if(number)sources.push('同一番組の公開数値変化｜'+date(e.numericFrom)+'〜'+date(e.numericTo));
  return sources.map(x=>'<li>'+esc(x)+'</li>').join('');
 };
 const group=(label,key,rows)=>'<section aria-labelledby="'+key+'"><h2 id="'+key+'">'+label+' <span class="count">'+rows.length+'件</span></h2>'+(rows.length?'<div class="grid">'+rows.map(r=>'<article><header><span class="chip '+(r.p==='nico'?'nico':'kick')+'">'+(r.p==='nico'?'ニコニコ':'Kick')+'</span> <span class="chip">'+(r.numericOnly?'数値速報のみ':key==='paper'?'新聞':key==='article'?'確認資料付き記事':'新着観測速報')+'</span><small>'+esc(r.id)+'｜'+esc(date(r.at))+'</small></header><h3>'+esc(r.heading)+'</h3><p class="body">'+esc(r.body)+'</p><h4>確認資料</h4><ul>'+facts(r)+'</ul><small>'+esc(r.scope)+'</small></article>').join('')+'</div>':'<p class="empty">確認資料が不足しています。未確認の内容は掲載しません。</p>')+'</section>';
 return '<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AI編集部・非公開品質確認</title><style>body{margin:0;background:#f3f6fa;color:#17233b;font:16px/1.6 system-ui,sans-serif}main{max-width:1200px;margin:auto;padding:clamp(12px,4vw,32px)}.notice{background:#fff4d9;padding:12px;border-left:5px solid #966500}section{margin:28px 0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(290px,100%),1fr));gap:14px}article{min-width:0;background:#fff;border-radius:12px;padding:16px;border:1px solid #cfd8e5;overflow-wrap:anywhere}h2,h3,h4{line-height:1.4}small{display:block;color:#40516c}.chip,.count{display:inline-block;border-radius:10px;background:#e7edf5;padding:3px 9px;font-size:13px}.nico{background:#0069b3;color:white}.kick{background:#176b37;color:white}.body{white-space:pre-line}.empty{padding:14px;background:white;border:1px dashed #9da9b8}ul{padding-left:20px}h4{margin-bottom:4px}</style><main><h1>AI編集部・品質確認</h1><p class="notice">非公開開発プレビュー・試験データ。公開停止中。実際の配信内容や取材結果ではありません。</p><p>観測 '+esc(count('observed'))+'枠｜対象外 '+esc(count('excluded'))+'枠｜記事資料不足 '+esc(count('awaitingEvidence'))+'枠</p><p>記事 '+articles.length+'件｜新聞 '+papers.length+'件｜速報 '+flashes.length+'件（数値速報のみ '+flashes.filter(r=>r.numericOnly===true).length+'件）</p><small>確認時刻 '+esc(date(d.at))+'。画像は保存静止画、コメントは取得分の集計。音声・映像は未取材。</small>'+group('AI記事','article',articles)+group('AI新聞','paper',papers)+group('AIニュース速報','flash',flashes)+'</main></html>';
}
