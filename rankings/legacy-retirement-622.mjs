// Public Web UI only. Do not retire API data, saved records, or home/admin routes.
export const LEGACY_END_622=Date.UTC(2026,11,31,15,0,0);
const legacyPaths=new Set(['/rankings','/rankings/','/rankings/index.html','/rankings.html','/embed/rankings','/embed/rankings/','/live-ranking','/live-ranking/','/api/ranking-page','/home-ranking']);
export function isLegacyPublic622(url){
 return legacyPaths.has(url.pathname)||(url.pathname==='/'&&url.searchParams.get('page')==='rankings');
}
function platform622(value){
 const v=String(value||'').toLowerCase();
 return v==='kick'?'kick':v==='nico'||v==='niconico'?'niconico':v==='all'||v==='combined'?'combined':null;
}
export function legacyPlatform622(url){
 for(const key of ['rankView','platform','service']){const p=platform622(url.searchParams.get(key));if(p)return p;}
 return null;
}
export function legacyTarget622(url){return '/rankings/next'+(legacyPlatform622(url)?'/'+legacyPlatform622(url):'');}
export function legacyRedirect622(request,now=Date.now()){
 const url=new URL(request.url);
 if(now<LEGACY_END_622||!['GET','HEAD'].includes(request.method)||!isLegacyPublic622(url))return null;
 return new Response(null,{status:302,headers:{location:legacyTarget622(url),'cache-control':'no-store, max-age=0'}});
}
const styles='<style>#legacyRetire622{box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:10px 14px;background:#fff4d6;border-block:1px solid #ebc76d;color:#503900;font:600 13px/1.55 system-ui,sans-serif;width:100%;position:relative;z-index:5}#legacyRetire622 a{color:#174e96;text-decoration:underline;font-weight:700}#legacyRetire622 strong{font-weight:850}#legacyRetire622[hidden],a[data-retired-legacy622][hidden]{display:none!important}body.legacy-shared622 #screen{top:var(--legacy-notice-height622,74px)}body.legacy-shared622 #status:not(.standby){margin-top:var(--legacy-notice-height622,74px)}body.legacy-shared622 #legacyRetire622{position:fixed;top:0;left:0;right:0}@media(max-width:480px){#legacyRetire622{padding:8px 10px;gap:4px 10px;font-size:12px}}</style>';
export function legacyNotice622(html,{mode='new',url=new URL('https://ranking.invalid/'),shared=false,now=Date.now()}={}){
 const after=now>=LEGACY_END_622;
 const old=mode==='old';
 const title=after?'旧ランキングは2026年12月31日で終了しました。':'旧ランキングは2026年12月31日 23:59（日本時間）で終了します。';
 const detail=after?'新ランキングをご利用ください。':'2027年1月1日 0:00から新ランキングへ移行します。';
 const target=legacyTarget622(url),explicit=Boolean(legacyPlatform622(url));
 const notice='<aside id="legacyRetire622" role="status"><strong>'+title+'</strong><span id="legacyRetireDetail622">'+detail+'</span><a href="/rankings/next/niconico">ニコニコ新ランキング</a><a href="/rankings/next/kick">Kick新ランキング</a></aside>';
 const script='<script>(()=>{const el=document.getElementById("legacyRetire622");const old='+old+',explicit='+explicit+',target='+JSON.stringify(target)+',deadline='+JSON.stringify(Math.max(0,LEGACY_END_622-now))+';const start=performance.now();const links=()=>document.querySelectorAll("a[data-retired-legacy622]");function retire(){if(old){let to=target;if(!explicit){try{const p=localStorage.getItem("kanachin-ranking-view");if(p==="kick")to="/rankings/next/kick";else if(p==="nico")to="/rankings/next/niconico";else if(p==="all")to="/rankings/next/combined"}catch{}}location.replace(to);return}if(el){el.querySelector("strong").textContent="旧ランキングは2026年12月31日で終了しました。";document.getElementById("legacyRetireDetail622").textContent="新ランキングをご利用ください。"}links().forEach(a=>a.hidden=true)}if('+shared+'){document.body.classList.add("legacy-shared622");const update=()=>document.body.style.setProperty("--legacy-notice-height622",el.getBoundingClientRect().height+"px");update();if(typeof ResizeObserver==="function")new ResizeObserver(update).observe(el);window.addEventListener("resize",update)}if(old&&!'+shared+'){try{if(window.parent!==window&&window.parent.document.getElementById("legacyRetire622"))el.hidden=true}catch{}}function check(){const left=deadline-(performance.now()-start);if(left<=0)retire();else setTimeout(check,Math.min(left,2147483647))}document.addEventListener("visibilitychange",()=>{if(deadline-(performance.now()-start)<=0)retire()});check()})();</script>';
 // Keep the element IDs used by existing core code: hidden links are never removed.
 if(!old)html=html.replace(/<a\b([^>]*\bhref=["']\/api\/ranking-page(?:\?[^"']*)?["'][^>]*)>([^<]*)<\/a>/gi,(full,attrs,label)=>{
  if(/class=["'][^"']*\branking-entry\b/.test(attrs))return full.replace(/href=["']\/api\/ranking-page(?:\?[^"']*)?["']/i,'href="/rankings/next"');
  return '<a data-retired-legacy622'+(after?' hidden':'')+' '+attrs+'>旧ランキング（12/31終了）</a>';
 });
 html=html.replace(/<\/head>/i,styles+'</head>').replace(/<body\b[^>]*>/i,m=>m+notice);
 return html.replace(/<\/body>/i,script+'</body>');
}
