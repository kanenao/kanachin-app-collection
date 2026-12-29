// Single authenticated administrator shell. The two existing pages retain
// their original API handlers and form actions; only display is consolidated.
const part=(html,tag)=>html.match(new RegExp('<'+tag+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+tag+'>','i'))?.[1]||'';
const pane=(id,body,hidden=true)=>'<div id="admin-pane-'+id+'" class="admin-pane322" data-admin-pane="'+id+'"'+(hidden?' hidden':'')+'>'+body+'</div>';
const labels=[['ranking','ランキング運営・アクセス統計'],['budget','Cloudflare・無料枠'],['kick','Kick API・公式購読'],['tools','配信取材室・障害診断']];
const style=`
main{width:min(1200px,calc(100% - 24px));margin:18px auto;min-width:0}
.admin-top322{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px}
.admin-top322 h1{font-size:clamp(20px,4vw,27px);margin:0}.admin-top322 p{margin:2px 0}
.admin-top322 form{margin:0}.admin-links322{display:flex;flex-wrap:wrap;gap:8px 14px;font-size:13px;margin:8px 0 16px}
.admin-nav322{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(180px,100%),1fr));gap:8px;border:1px solid var(--line);border-radius:12px;padding:8px;background:var(--paper)}
.admin-nav322 a{display:grid;min-height:44px;align-content:center;text-decoration:none;text-align:center;color:var(--ink);font-weight:700;padding:8px;border-radius:8px;overflow-wrap:anywhere}
.admin-nav322 a:hover,.admin-nav322 a:focus-visible{background:var(--bg);outline:2px solid #1859b8;outline-offset:1px}
.admin-nav322 a[aria-current="page"]{background:#1859b8;color:#fff}
.admin-pane322[hidden],#admin-expired322[hidden],#admin-nav322[hidden],#dashboard[hidden],#login[hidden]{display:none!important}
.admin-pane322{min-width:0}.admin-pane322 .kick-api-settings{margin:14px 0}
.admin-pane322 .kick-api-grid{grid-template-columns:repeat(auto-fit,minmax(min(170px,100%),1fr))}
.admin-pane322 .budget-meters{grid-template-columns:repeat(auto-fit,minmax(min(180px,100%),1fr))}
.admin-pane322 input{max-width:100%}.admin-pane322 form{overflow-wrap:anywhere}
.admin-ranking322 h1{font-size:22px;margin:16px 0 4px}.admin-ranking322 h2{font-size:18px;margin:0 0 14px}
.admin-ranking322 section{background:#fff;border:1px solid var(--line);border-radius:12px;padding:16px;margin:14px 0}
.admin-ranking322 .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(185px,100%),1fr));gap:12px}
.admin-ranking322 .card{padding:14px;border:1px solid var(--line);border-top:3px solid #2665a8;border-radius:6px;min-width:0}
.admin-ranking322 .card strong{display:block;font-size:30px;font-variant-numeric:tabular-nums;margin:8px 0;overflow-wrap:anywhere}
.admin-ranking322 .card p{font-size:12px;margin:0}.admin-ranking322 p,.admin-ranking322 small{color:var(--muted)}
.admin-ranking322 .toolbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.admin-ranking322 .secondary{background:#fff;color:#225eae;border:1px solid #bfcedd;border-radius:8px;padding:8px 14px;font-weight:700}
.admin-ranking322 .tablewrap{overflow:auto}.admin-ranking322 table{border-collapse:collapse;width:100%;white-space:nowrap}
.admin-ranking322 td,.admin-ranking322 th{padding:10px;text-align:left;border-bottom:1px solid #e5ebf1}.admin-ranking322 th{font-size:12px;color:#536b82}
.admin-ranking322 .bar{height:9px;border-radius:4px;background:#e9eff5;overflow:hidden;min-width:0}.admin-ranking322 .bar i{display:block;background:#2665a8;height:100%}
.admin-ranking322 .row{display:grid;grid-template-columns:minmax(74px,92px) minmax(40px,1fr) 58px;gap:8px;align-items:center;padding:5px 0;font-variant-numeric:tabular-nums}
.admin-ranking322 .note{font-size:12px}
@media(max-width:450px){.admin-nav322{grid-template-columns:repeat(2,minmax(0,1fr));font-size:12px}.admin-pane322 .kick-api-settings,.admin-ranking322 section{padding:12px}.admin-top322{align-items:flex-start}.admin-pane322 .heading{flex-wrap:wrap}.admin-pane322 .kick-api-settings h2{font-size:19px}}
`;
const navigation=`(()=>{
const nav=document.getElementById('admin-nav322'),panes=[...document.querySelectorAll('[data-admin-pane]')];
let expired=false;
function show(){
 if(expired)return;
 const target=location.hash.slice(1),id=panes.some(p=>p.dataset.adminPane===target)?target:'ranking';
 for(const p of panes)p.hidden=p.dataset.adminPane!==id;
 for(const a of nav.querySelectorAll('a')){if(a.hash==='#'+id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
 document.dispatchEvent(new CustomEvent('admin-panel322',{detail:id}));
}
window.addEventListener('hashchange',show);
document.addEventListener('admin-expired322',()=>{expired=true;nav.hidden=true;for(const p of panes)p.hidden=true;document.getElementById('admin-expired322').hidden=false;});
show();
})();`;

// Known static templates, not remote/user-provided HTML. If anchors ever
// change, retain the legacy page rather than silently removing its controls.
export function unifiedAdminPage322(legacy,ranking,rankingEnabled=true){
 const legacyMain=part(legacy,'main'),rankingMain=part(ranking,'main');
 const sections=[...legacyMain.matchAll(/<section\b[\s\S]*?<\/section>/gi)].map(m=>m[0]);
 const budget=sections.find(s=>s.includes('id="free-budget"')),kick=sections.find(s=>s.includes('id="kick-api"')),subscriptions=sections.find(s=>s.includes('対象配信者の公式イベント購読'));
 const reporter=sections.find(s=>s.includes('<h2>配信取材室</h2>')),board=sections.find(s=>s.includes('<h2>かなちん掲示板｜接続診断</h2>')),health=sections.find(s=>s.includes('<h2>自宅サーバー取得状況</h2>')),errors=sections.find(s=>s.includes('<h2>ランキング障害記録</h2>'));
 if(![budget,kick,subscriptions,reporter,health,errors,rankingMain].every(Boolean))return legacy;
 const baseScript=part(legacy,'script');
 const visible=(id)=>"!document.getElementById('admin-pane-"+id+"').hidden";
 // No extra active poll: only the selected tab runs its existing fetches.
 const legacyScript=baseScript
  .replace('if(body.dataset.readonly!=="1")void load();',"let first=true;const maybeLoad=()=>{if(first&&body.dataset.readonly!=='1'&&"+visible('kick')+"){first=false;void load();}};document.addEventListener('admin-panel322',maybeLoad);maybeLoad();")
  .replace('void load();setInterval(()=>{if(!document.hidden)void load();},60000);',"const maybeLoad=()=>{if(!document.hidden&&"+visible('budget')+")void load();};document.addEventListener('admin-panel322',maybeLoad);maybeLoad();setInterval(maybeLoad,60000);")
  .replace('if(res.status===401)throw Error("auth");',"if(res.status===401){document.dispatchEvent(new Event('admin-expired322'));throw Error('auth');}")
  .replace('if(!response.ok)throw Error("HTTP "+response.status);',"if(response.status===401)document.dispatchEvent(new Event('admin-expired322'));if(!response.ok)throw Error('HTTP '+response.status);")
  .replace('let d;try{d=await res.json();}',"if(res.status===401)document.dispatchEvent(new Event('admin-expired322'));let d;try{d=await res.json();}");
 const rankingBody=rankingEnabled?rankingMain.replace('<a href="/admin">既存管理画面（ログアウト）</a>','')
  :'<h1>ランキング運営・アクセス統計</h1><section><p>アクセス統計は現在無効です。Cloudflareの管理設定・D1の設定をご確認ください。自宅サーバーの取得状況は「Cloudflare・無料枠」または「配信取材室・障害診断」で確認できます。</p></section>';
 const rankScript=rankingEnabled?part(ranking,'script')
  .replace('if(r.status===401){',"if(r.status===401){document.dispatchEvent(new Event('admin-expired322'));")
  .replace('setInterval(()=>{if(!document.hidden)refresh();},30000);refresh();',"const maybeRefresh=()=>{if(!document.hidden&&"+visible('ranking')+")refresh();};document.addEventListener('admin-panel322',maybeRefresh);setInterval(maybeRefresh,30000);maybeRefresh();"):'';
 // Preserve all original sections and their forms; the old link to the
 // separate ranking page is deliberately omitted because it is now inline.
 const nav=labels.map(([id,label])=>'<a href="#'+id+'">'+label+'</a>').join('');
 const top='<div class="admin-top322"><div><h1>統合管理者ページ</h1><p>KANACHIN LIVE AI RANKING ｜ 管理者専用</p></div><form method="post" action="/admin/logout"><button class="kick-check" type="submit">ログアウト</button></form></div><p class="admin-links322"><a href="/">← ホームページ</a><a href="/rankings/next">新ランキング</a><a href="/api/ranking-page">旧ランキング</a><a href="/admin/live-reporter">配信取材室を開く</a>'+(board?'<a href="/rankings/board/admin" class="kick-check">掲示板管理センターを開く</a><a href="/admin/board-check" class="kick-check">掲示板の接続を診断する</a>':'')+'</p><p class="hint">共通の管理者セッション（有効期限1時間）で操作できます。表示中のタブのみ既存の自動取得を実施します。</p>';
 return '<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>KANACHIN｜統合管理者ページ</title><style>'+part(legacy,'style')+style+'</style></head><body><main>'+top+'<nav id="admin-nav322" class="admin-nav322" aria-label="管理メニュー">'+nav+'</nav><section id="admin-expired322" class="kick-api-settings" hidden><h2>管理者セッションの期限切れ</h2><p><a href="/admin">管理者ログインへ</a></p></section>'+pane('ranking','<div class="admin-ranking322">'+rankingBody+'</div>',false)+pane('budget',budget)+pane('kick',kick+subscriptions)+pane('tools',(board||'')+reporter+health+errors)+'</main><script>'+navigation+'</script><script>'+legacyScript+'</script><script>'+rankScript+'</script></body></html>';
}
