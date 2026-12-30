// First-party standalone viewing workspace. The exact same audited ranking
// player/chat/directory code and CSS is shared via explicit source boundaries.
// No ranking scripts, AI, event data, media capture/relay or background fanout.
export function watchStandaloneTarget721(raw){
 const q=new URLSearchParams(raw),old=q.has('watchPlatform')||q.has('watchId')||q.has('watchOnly');
 const pKey=old?'watchPlatform':'platform',idKey=old?'watchId':'id';
 const p=q.get(pKey)||'nico',id=q.get(idKey)||'';
 const reserved=['events','browse','categories','login','signup','settings','search','dashboard','privacy','terms','about','following','videos','clips','api'];
 const valid=['nico','kick'].includes(p)&&(!id||(p==='nico'?/^lv\d{5,15}$/.test(id):/^[a-z0-9_-]{1,40}$/.test(id)&&!reserved.includes(id)));
 const ambiguous=q.getAll(pKey).length>1||q.getAll(idKey).length>1||q.has(pKey)&&!q.get(pKey)||old&&(!q.has(pKey)||!q.has(idKey)||q.getAll('watchOnly').length!==1||q.get('watchOnly')!=='1'||q.has('platform')||q.has('id'))||q.has(idKey)&&(!q.has(pKey)||!id);
 return !valid||ambiguous?{p:'nico',id:null,invalid:true}:{p,id:id||null,invalid:false};
}
// Redirect only historical player URLs on known ranking paths; never carry
// arbitrary query data or external addresses into the viewing page.
export function watchLegacyRedirect728(url){
 if(!/^\/rankings\/next(?:\.html|\/(?:niconico|nico|kick))?\/?$/.test(url.pathname))return null;
 if(!url.searchParams.has('watchOnly'))return null;
 const target=watchStandaloneTarget721(url.search);
 if(target.invalid||!target.id)return '/KANACHINTV?platform=invalid';
 return '/KANACHINTV?'+new URLSearchParams({platform:target.p,id:target.id});
}
// Canonical brand URL: legacy dedicated address and spelling aliases retain
// only a validated platform/programme selection, never arbitrary query data.
export function watchEntryRedirect729(url){
 const legacy=watchLegacyRedirect728(url);if(legacy)return legacy;
 const alias=/^\/rankings\/watch\/?$/.test(url.pathname)||(/^\/kanachintv\/?$/i.test(url.pathname)&&url.pathname!=='/KANACHINTV');
 if(!alias)return null;
 const target=watchStandaloneTarget721(url.search);if(target.invalid)return '/KANACHINTV?platform=invalid';
 if(!url.search)return '/KANACHINTV';
 return '/KANACHINTV?'+new URLSearchParams(target.id?{platform:target.p,id:target.id}:{platform:target.p});
}
// Read-only first-party emergency endpoint, Kick official API only. Never
// treat a held frame, stale observation, generic snapshot or unknown source
// as a current live programme.
export function watchKickOfficialFallback733(doc,now){
 const f=doc?.kick,at=Date.parse(f?.fetchedAt);
 if(f?.status!=='ok'||f.source!=='Kick公式API'||f.simple316!==true||f.stale!==false||!Number.isFinite(at)||at>now+30000||now-at>120000||!Array.isArray(f.entries)||f.entries.length>50)return null;
 return {...f,entries:f.entries.filter(r=>r&&typeof r.id==='string'&&/^[a-z0-9_-]{1,40}$/.test(r.id)&&/^[1-9]\d{0,14}$/.test(String(r.kickOfficialId||''))&&!r.held&&!r.stale&&r.live!==false)};
}
function sharedPart(raw,kind){
 const a='/* WATCH_SHARED_'+kind+'_BEGIN_721 */',b='/* WATCH_SHARED_'+kind+'_END_721 */';
 if(typeof raw!=='string'||raw.split(a).length!==2||raw.split(b).length!==2)throw Error('shared player boundaries unavailable');
 const start=raw.indexOf(a)+a.length,end=raw.indexOf(b);if(end<=start||end-start>120000)throw Error('shared player bounds');
 const part=raw.slice(start,end);if(/<\/(?:script|style)\s*>/i.test(part))throw Error('unsafe shared block');
 return part;
}
const adapter=String.raw`
const standaloneWatch721=true,frames={nico:null,kick:null};
let platform='nico',watchStandaloneTimer721=null,watchStandaloneDirectoryAbort721=null;
const watchStandalonePending721=new Map(),watchStandaloneDue721=new Map();
const reserved721=new Set(['events','browse','categories','login','signup','settings','search','dashboard','privacy','terms','about','following','videos','clips','api']);
const validId=(p,id)=>typeof id==='string'&&(p==='nico'?/^lv\d{5,15}$/.test(id):p==='kick'&&/^[a-z0-9_-]{1,40}$/.test(id)&&!reserved721.has(id));
const safeText=(v,max=150)=>typeof v==='string'?v.trim().slice(0,max):'';
const nonneg=v=>Number.isSafeInteger(v)&&v>=0?v:null;
const fmt=v=>Number.isSafeInteger(v)?v.toLocaleString('ja-JP'):'—';
const editorialTime=at=>new Date(at).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'});
function el(tag,text,cls){const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;}
function rightText354(n,t){if(n&&n.textContent!==t)n.textContent=t;}
function rightDraft354(){return document.createElement('div');}
function rightRow354(e,id){e.dataset.sideKey354=String(id);return e;}
function rightCommit354(host,children){const scroll=host.scrollTop;host.replaceChildren(...children);host.scrollTop=scroll;}
function validFrame(f,now){const t=Date.parse(f?.fetchedAt);return f?.status==='ok'&&Array.isArray(f.entries)&&f.entries.length<=150&&Number.isFinite(t)&&t<=now+30000&&now-t<=900000;}
function staleFrame(f,now){return f?.stale===true||now-Date.parse(f?.fetchedAt)>(f?.home?180000:120000);}
function durationText272(seconds){if(!Number.isSafeInteger(seconds)||seconds<0)return '未確認';return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(x=>String(x).padStart(2,'0')).join(':');}
function kickTeamId538(r){const ids=[r?.viewerBroadcasterId288,r?.kickOfficialId,r?.kickBroadcasterId].filter(x=>x!=null&&x!=='').map(String);return ids.length&&ids.every(s=>/^[1-9]\d{0,14}$/.test(s)&&s===ids[0])?ids[0]:null;}
function accountAvatar(r,p){return watchDirectoryAvatar604(r,p);}
function value(p,key,r,now){if(p!=='kick'||key!=='viewers'||r?.viewerObservationVerified287!==true)return null;const at=typeof r.viewerObservedAt287==='number'?r.viewerObservedAt287:Date.parse(r.viewerObservedAt287);return Number.isFinite(at)&&at<=now+30000&&now-at<=180000?nonneg(r.viewers):null;}
function summonRelocate352(){} // ranking-only gift decoration intentionally absent
function rankingPlatformPath541(p){return '/rankings/next/'+(p==='kick'?'kick':'niconico');}
function syncRankingCanonical541(){}
function paint(){}
function update(){return watchStandaloneFrames721(platform);}
function watchStandaloneDirectoryController721(){watchStandaloneDirectoryAbort721?.abort();return watchStandaloneDirectoryAbort721=new AbortController();}
function watchStandaloneFrames721(p){
 if(document.hidden||!['nico','kick'].includes(p))return Promise.resolve();
 if(watchStandalonePending721.has(p))return watchStandalonePending721.get(p).work;
 if(Date.now()<(watchStandaloneDue721.get(p)||0))return Promise.resolve();
 const controller=new AbortController(),slot={controller,work:null};watchStandaloneDue721.set(p,Date.now()+30000);watchStandalonePending721.set(p,slot);
 const active=()=>!controller.signal.aborted&&!document.hidden&&watchStandalonePending721.get(p)===slot;
 const get=async(path,ms)=>{const r=await fetch(path,{cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(ms)])});if(!r.ok)throw Error('frame');return r.json();};
 slot.work=(async()=>{try{let f=null;try{const d=await get('/api/home-ranking-data?lite='+p,12000);f=d?.frames?.[p];}catch{}if(!active())return;if(p==='kick'&&(!validFrame(f,Date.now())||staleFrame(f,Date.now()))){try{f=watchKickOfficialFallback733(await get('/api/ranking-fallback?service=kick',15000),Date.now());}catch{f=null;}}if(!active())return;if(validFrame(f,Date.now())&&!staleFrame(f,Date.now()))frames[p]=f;else if(frames[p])frames[p]={...frames[p],stale:true};if(p===siteWatchState347?.p){siteWatchRefresh347(Date.now());if(p==='kick'&&f?.simple316===true)document.getElementById('watchSelection721').textContent='Kick ｜ 選局中 '+siteWatchState347.id+'（Kick公式代替取得・自宅版取得待ち）';}if(p===watchDir422.p)siteWatchDirectoryPaint422();}catch{}finally{if(watchStandalonePending721.get(p)===slot)watchStandalonePending721.delete(p);}})();
 return slot.work;
}
function watchStandaloneSelection721(p,id){
 platform=p;document.body.dataset.platform=p;document.getElementById('watchBack721').href='/KANACHINTV?platform='+p;document.getElementById('watchRank731').href=rankingPlatformPath541(p);
 const status=document.getElementById('watchSelection721');status.textContent=(p==='nico'?'ニコニコ':'Kick')+' ｜ 選局中 '+id+'（放送・視聴状態は公式の確認結果をご覧ください）';
 history.replaceState(null,'','/KANACHINTV?'+new URLSearchParams({platform:p,id}));void watchStandaloneFrames721(p);
}
function watchStandaloneClosed721(){
 const v=siteWatch347;watchChatRoom353='';watchChatSession353='';watchChatSource353=[];watchChatSeen353.clear();watchChatCount355=0;watchChatRender353();
 if(watchChat353){watchChat353.status.textContent='配信元コメント：番組選択後すぐ取得';watchChat353.source.removeAttribute('href');}
 if(v){v.primaryValue.textContent=v.commentValue.textContent='未取得';v.timing.textContent='開始：未取得 ／ 経過：未取得';v.address.value='';v.availability.hidden=true;v.avatar.replaceChildren();v.historyLink.hidden=true;}
 location.assign('/KANACHINTV?platform='+platform);
}
function watchStandalonePause721(){for(const x of watchStandalonePending721.values())x.controller.abort();watchStandalonePending721.clear();watchStandaloneDue721.clear();watchStandaloneDirectoryAbort721?.abort();watchDir422.token++;watchDir422.loading=false;watchDir422.at=0;}
function watchStandaloneInit721(){
 const target=watchStandaloneTarget721(location.search);platform=target.p;document.body.dataset.platform=platform;document.getElementById('watchBack721').href='/KANACHINTV?platform='+platform;document.getElementById('watchRank731').href=rankingPlatformPath541(platform);
 const v=siteWatchPanel347();if(!v)return;
 if(target.invalid){document.getElementById('watchSelection721').textContent='選局URLが無効です。放送中の番組または公式URLから選び直してください。';siteWatchDirectoryOpen422(platform);}
 else if(target.id){siteWatchOpen347({id:target.id,name:target.id,title:'選局した配信 '+target.id},platform,true);const selected=siteWatchState347;void watchStandaloneFrames721(platform).then(()=>{if(target.p!=='kick'||document.hidden||siteWatchState347!==selected||!siteWatchActive357||siteWatchFrame347)return;const f=frames.kick,r=(f?.entries||[]).find(x=>x.id===target.id&&!x.held&&!x.stale&&x.live!==false);if(!r||!validFrame(f,Date.now())||staleFrame(f,Date.now())){v.status.textContent='放送中の確認待ち。公式プレイヤーを手動で開くか、公式サイトをご利用ください。';return;}selected.title=safeText(r.title,180)||target.id;selected.name=safeText(r.name,100)||target.id;siteWatchStart347();});}
 else{siteWatchDirectoryOpen422(platform);void watchStandaloneFrames721(platform);}
 document.addEventListener('visibilitychange',()=>{if(document.hidden){watchStandalonePause721();watchChatCancel603();if(siteWatchActive357&&watchChat353)watchChat353.status.textContent='配信元コメント：タブ非表示のため取得一時停止';}else{if(siteWatchState347){void watchStandaloneFrames721(siteWatchState347.p);if(siteWatchActive357&&watchChat353?.mode.value!=='own'){watchChatDue353=0;void watchChatTick353(Date.now());}}if(v.directory.open)void siteWatchDirectoryLoad422();}});
 window.addEventListener('pagehide',()=>{clearInterval(watchStandaloneTimer721);watchStandalonePause721();siteWatchCloseFrame347();});
 window.addEventListener('pageshow',e=>{if(!e.persisted)return;watchStandaloneTimer721=setInterval(watchStandaloneTick721,30000);if(siteWatchState347){v.start.disabled=false;v.status.textContent='戻りました。公式プレイヤーを開いて再開できます。';void watchStandaloneFrames721(siteWatchState347.p);}else siteWatchDirectoryOpen422(platform);});
 watchStandaloneTimer721=setInterval(watchStandaloneTick721,30000);
}
function watchStandaloneTick721(){if(document.hidden)return;if(siteWatchState347)void watchStandaloneFrames721(siteWatchState347.p);if(siteWatch347?.directory.open&&watchDir422.p==='kick')void watchStandaloneFrames721('kick');}
`;
export function watchStandaloneHtml721(rankingHtml){
 const css=sharedPart(rankingHtml,'CSS'),player=sharedPart(rankingHtml,'JS');
 const obsStart=rankingHtml.indexOf('function kickObservation286('),obsEnd=rankingHtml.indexOf('function detailMetricData(',obsStart);
 if(obsStart<0||obsEnd<=obsStart||obsEnd-obsStart>4000)throw Error('shared metric helper unavailable');
 const metrics=rankingHtml.slice(obsStart,obsEnd);
 if(/<\/script\s*>/i.test(metrics))throw Error('unsafe metric helper');
 return '<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KANACHINTV｜LIVE視聴専用ページ</title><style>'+String.raw`
 :root{--accent:#006fce;--pale:#edf6ff;--line:#dedede;--ink:#252525}*{box-sizing:border-box}body{margin:0;background:#eef3f8;color:var(--ink);font:15px/1.5 system-ui,"Meiryo",sans-serif}body[data-platform=nico]{--accent:#006fce;--pale:#edf6ff;background:#f5f5f5}body[data-platform=kick]{--accent:#22753e;--pale:#e6f5e9;--line:#dce4ee;--ink:#1b2b40}header{background:white;border-bottom:3px solid var(--accent);padding:10px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}header b{font-size:18px;color:var(--accent)}a{color:var(--accent);overflow-wrap:anywhere}button,input,select{font:inherit}button{cursor:pointer}.wrap{width:min(100%,1440px);margin:auto;padding:16px}.wrap>main{padding:10px;color:#50677d;font-size:13px}.refresh{border:1px solid var(--line);border-radius:5px;background:white;color:var(--accent);padding:6px 9px}.muted{color:#526477}#watchSelection721{font-size:13px;color:#435b6e;margin:3px 0}.site-watch347{overflow-wrap:anywhere}.site-watch347 [hidden]{display:none!important}@media(max-width:550px){.wrap{padding:8px}header{padding:8px 10px}}
 `+css+String.raw`
 /* KANACHINTV: large white gothic characters, thin dark edge and small shadow. */
 .watch-chat-moving353,.watch-chat-moving353[data-kind353=own]{font-family:"Meiryo","Yu Gothic UI","Hiragino Kaku Gothic ProN","Noto Sans CJK JP",sans-serif;font-weight:800;letter-spacing:0;color:#fff;-webkit-text-stroke:.035em #171717;paint-order:stroke fill;text-shadow:1px 1.5px 2px #000,0 0 1px #000;line-height:1.1}
 `+'</style></head><body><header><div><b>▶ KANACHINTV</b><p id="watchSelection721" role="status">配信を選択してください</p></div><nav style="display:flex;gap:12px;flex-wrap:wrap"><a id="watchBack721" href="/KANACHINTV">← KANACHINTVトップ</a><a id="watchRank731" href="/rankings/next/niconico">ランキング</a></nav></header><div class="wrap"><main>公式の視聴プレイヤーを使用します。映像の中継・保存は行いません。外部視聴・ログイン制限は公式サイトをご確認ください。配信元コメントは選局した1番組の公開取得分のみです。</main></div><script>'+watchStandaloneTarget721.toString()+'\n'+watchKickOfficialFallback733.toString()+'\n'+adapter+'\n'+metrics+'\n'+player+'\nwatchStandaloneInit721();</script></body></html>';
}
