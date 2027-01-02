import {watchCreatorTarget741,watchCreatorHref741,nicoFixedAddress743} from './watch-creator-741.mjs';
import {SHARED_CHAT_CLIENT770,SHARED_CHAT_STYLE770} from './tv-shared-chat-client-770.mjs';
import {watchFavoriteKeys744,watchFavoriteNumeric744,watchFavoriteIdentity744,watchFavoriteMeta744,watchFavoriteHref744} from './watch-favorites-744.mjs';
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
const fixedCreator741=watchCreatorTarget741(location.pathname);let creatorTimer741=null,creatorRequest741=null,creatorUid741=null,creatorKey741='',creatorClosed741='',creatorUi741=null,watchCreatorAutoPlayback743=true;
let platform='nico',watchStandaloneTimer721=null,watchStandaloneDirectoryAbort721=null,watchClockTimer739=null,watchBar739=null;
let sharedOrdinary770=null;
function sharedOrdinaryDetach770(){if(sharedOrdinary770){sharedOrdinary770.dispose?.();sharedOrdinary770=null;}}
function sharedOrdinarySync770(s,d,now){if(fixedCreator741||sharedMode916==="off")return;const c=s===siteWatchState347&&!s.commentConflict773?s.commentCreator773:null,match=c?.room?.match(/^fixed-creator\|(nico|kick)\|([^|]+)$/);if(!match){sharedOrdinaryDetach770();return;}const t={p:match[1],id:match[2],program:s.id,start:c.start,...(match[1]==='kick'?{uid:c.uid}:{})},key=c.room+'|'+(c.uid||'')+'|'+c.start;if(sharedOrdinary770?.key===key&&sharedOrdinary770.state===s)return;sharedOrdinaryDetach770();const x=watchProgramState774(d,s.p,s.id,now);if(x?.state!=='live'||x.start!==c.start||!s.programLive774)return;const dispose=mountSharedChat770(siteWatch347?.chatColumn,{...t,directHome935:sharedMode916==="direct"},sharedMode916!=="manual");if(dispose)sharedOrdinary770={key,state:s,dispose};}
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
 if(fixedCreator741||document.hidden||!['nico','kick'].includes(p))return Promise.resolve();
 if(watchStandalonePending721.has(p))return watchStandalonePending721.get(p).work;
 if(Date.now()<(watchStandaloneDue721.get(p)||0))return Promise.resolve();
 const controller=new AbortController(),slot={controller,work:null};watchStandaloneDue721.set(p,Date.now()+30000);watchStandalonePending721.set(p,slot);
 const active=()=>!controller.signal.aborted&&!document.hidden&&watchStandalonePending721.get(p)===slot;
 const get=async(path,ms)=>{const r=await fetch(path,{cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(ms)])});if(!r.ok)throw Error('frame');return r.json();};
 slot.work=(async()=>{try{let f=null;try{const d=await get('/api/home-ranking-data?lite='+p,12000);f=d?.frames?.[p];}catch{}if(!active())return;if(p==='kick'&&(!validFrame(f,Date.now())||staleFrame(f,Date.now()))){try{f=watchKickOfficialFallback733(await get('/api/ranking-fallback?service=kick',15000),Date.now());}catch{f=null;}}if(!active())return;if(validFrame(f,Date.now())&&!staleFrame(f,Date.now()))frames[p]=f;else if(frames[p])frames[p]={...frames[p],stale:true};if(p===siteWatchState347?.p){siteWatchRefresh347(Date.now());watchCreatorLink741();if(p==='kick'&&f?.simple316===true)document.getElementById('watchSelection721').textContent='Kick ｜ 選局中 '+siteWatchState347.id+'（Kick公式代替取得・自宅版取得待ち）';}if(p===watchDir422.p)siteWatchDirectoryPaint422();}catch{}finally{if(watchStandalonePending721.get(p)===slot)watchStandalonePending721.delete(p);}})();
 return slot.work;
}
function watchStandaloneBar739(left,stage,full,stop,start){
 const bar=el('section',null,'watch-player-bar739'),track=el('div',null,'watch-player-track739'),progress=el('div'),line=el('div',null,'watch-player-line739'),state=el('b','確認中'),time=el('strong','--:--:-- / --:--:--'),hint=el('small','番組経過・終了予定'),controls=el('div',null,'watch-player-controls739');
 track.append(progress);track.hidden=true;track.setAttribute('role','progressbar');track.setAttribute('aria-label','番組予定時間の経過（映像の再生位置ではありません）');track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');
 const flow=el('button','コメント ON'),screen=el('button','全画面 ⛶'),toggle=el('button','▶ 視聴');for(const b of [flow,screen,toggle])b.type='button';
 flow.onclick=()=>{const f=watchChat353?.flow;if(f){f.checked=!f.checked;f.dispatchEvent(new Event('change'));watchStandaloneClock739();}};screen.onclick=()=>full.click();toggle.onclick=()=>{if(siteWatchFrame347)stop.click();else start.click();watchStandaloneClock739();};
 controls.append(flow,screen);line.append(toggle,state,time,controls);bar.append(track,line,hint);stage.after(bar);
 watchBar739={bar,track,progress,state,time,hint,flow,screen,toggle,full,stop,fullHandler:full.onclick};
}
function watchStandaloneClock739(){
 const b=watchBar739,s=siteWatchState347;if(!b)return;
 if(fixedCreator741&&!s&&siteWatch347?.panel.dataset.waiting756==='true'){const off=creatorUi741?.stage.dataset.state==='offline';rightText354(b.state,off?'○ 放送休止中':'○ 確認中');b.state.dataset.live739='false';rightText354(b.time,'--:--:-- / --:--:--');rightText354(b.hint,off?'放送休止中・再生時間なし':'放送時間：公式情報の確認待ち');b.track.hidden=true;b.progress.style.width='0%';b.track.removeAttribute('aria-valuenow');rightText354(b.flow,'流し表示停止中');b.flow.disabled=true;b.flow.setAttribute('aria-pressed','false');b.toggle.disabled=true;rightText354(b.toggle,'▶ 視聴');b.screen.disabled=!siteWatch347.stage.requestFullscreen;return;}
 const now=Date.now(),mono=performance.now(),f=s&&frames[s.p],r=s&&(f?.entries||[]).find(x=>x.id===s.id),toTime=x=>typeof x==='number'?x:Date.parse(x||'');
 const frameOk=!!(s&&r&&validFrame(f,now)&&!staleFrame(f,now)&&!r.held&&!r.stale&&r.live!==false),p=s?.clock739,age=p?mono-p.observed:Infinity,proofOk=!!(p&&age>=0&&age<=120000),frameStart=toTime(r?.startedAt);
 const start=proofOk?p.start:frameOk?frameStart:NaN,clock=proofOk?p.serverNow+age:now,confirmed=!!(s&&!s.clockUnavailable739&&Number.isSafeInteger(start)&&start>0&&start<=clock&&(proofOk||frameOk));
 const frameEnd=frameOk&&frameStart===start&&s?.p==='nico'?toTime(r.scheduledEndAt??r.endAt):NaN,end=proofOk&&p.end?p.end:frameEnd,scheduled=confirmed&&Number.isSafeInteger(end)&&end>start&&end-start<=7*86400000;
 const elapsed=confirmed?Math.floor((clock-start)/1000):null,total=scheduled?Math.floor((end-start)/1000):null,over=scheduled&&clock>end;
 rightText354(b.state,confirmed?'● LIVE':'○ 確認中');b.state.dataset.live739=String(confirmed);
 rightText354(b.time,(elapsed===null?'--:--:--':durationText272(elapsed))+' / '+(total===null?'--:--:--':durationText272(total)));
 rightText354(b.hint,!confirmed?'放送時間：公式情報の確認待ち':over?'番組経過／終了予定超過・延長確認中':scheduled?'番組経過／公式終了予定まで（延長に追従）':'番組経過／終了予定未取得');
 b.track.hidden=!scheduled;if(scheduled){const percent=Math.max(0,Math.min(100,(clock-start)/(end-start)*100));b.progress.style.width=percent+'%';b.track.setAttribute('aria-valuenow',String(Math.floor(percent)));}else{b.progress.style.width='0%';b.track.removeAttribute('aria-valuenow');}
 const flow=watchChat353?.flow?.checked===true;rightText354(b.flow,flow?'コメント ON':'コメント OFF');b.flow.setAttribute('aria-pressed',String(flow));b.flow.disabled=!s;b.screen.disabled=!siteWatchFrame347;rightText354(b.toggle,siteWatchFrame347?'■ 停止':'▶ 視聴');b.toggle.disabled=!s||(!siteWatchFrame347&&siteWatch347?.start.disabled===true);
}
// Selected account's official programme history only. Nothing is replayed or
// captured locally; links are rebuilt from exact programme/VOD identities.
let watchHistory743=null;
function watchHistoryThumb746(r,p){if(typeof r.thumbnailUrl!=='string'||r.thumbnailUrl.length>2000)return null;try{const u=new URL(r.thumbnailUrl);if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash)return null;if(p==='kick'){if(u.hostname!=='web.kick.com'||!u.pathname.startsWith('/api/v1/videos/'+r.program+'/thumbnails/')||!/^\d+\.jpeg$/.test(u.pathname.split('/').at(-1))||u.search&&!/^\?cwt=[A-Za-z0-9_-]{1,1500}$/.test(u.search))return null;return u.href;}if(!/^(?:nicolive\.cdn\.nimg\.jp|secure-dcdn\.cdn\.nimg\.jp|asset\d{0,2}\.dlive\.nicovideo\.jp)$/.test(u.hostname)||!/\.(?:jpe?g|png|webp)$/i.test(u.pathname))return null;const embedded=u.pathname.match(/lv\d{5,15}/i);return embedded&&embedded[0]!==r.program?null:u.href;}catch{return null;}}
function watchHistoryTick746(){const s=watchHistory743;if(s&&!document.hidden&&!s.ctrl&&s.offset<=20&&Date.now()>=s.nextAt)void watchHistoryLoad743(s,false,true);}
function watchHistoryKey743(p,id){return p+'|'+id;}
function watchHistoryOpen743(p,id){
 if(!['nico','kick'].includes(p)||(p==='nico'?!/^[uc][1-9]\d{0,14}$/.test(id):!validId('kick',id)))return;
 const key=watchHistoryKey743(p,id);if(watchHistory743?.key===key)return;
 if(watchHistory743){watchHistory743.ctrl?.abort();watchHistory743.box.remove();}
 const box=el('section',null,'watch-history743'),heading=el('h2','配信履歴・過去の配信'),status=el('p','公式の公開履歴を取得中…'),list=el('div',null,'watch-history-list743'),actions=el('div',null,'watch-history-tools743'),filter=el('select'),refresh=el('button','履歴更新','refresh'),more=el('button','さらに過去の配信','refresh'),official=el('a','公式の配信履歴 ↗');
 status.setAttribute('role','status');filter.setAttribute('aria-label','過去の配信の表示条件');for(const [value,title] of [['all','すべての公開履歴'],['available','現在視聴可能な公式アーカイブ']]){const o=el('option',title);o.value=value;filter.append(o);}
 refresh.type=more.type='button';more.hidden=true;official.href=p==='kick'?'https://kick.com/'+id+'/videos':id[0]==='u'?'https://www.nicovideo.jp/user/'+id.slice(1)+'/live_programs':'https://ch.nicovideo.jp/ch'+id.slice(1);official.target='_blank';official.rel='noopener noreferrer';
 actions.append(filter,refresh,official);box.append(heading,el('p','公式のサムネイル付き履歴。過去の映像は公式プレイヤーを別タブで開きます。タイムシフトの視聴期限・ログインなどの公式条件があります。履歴は約2分ごとに更新します。','muted'),actions,status,list,more);
 document.querySelector('.wrap>main').before(box);const state=watchHistory743={key,box,status,list,filter,refresh,more,p,id,rows:[],offset:0,hasNext:false,ctrl:null,loaded:false,nextAt:Date.now()+120000,checkedAt:0,stale:false};
 filter.onchange=()=>watchHistoryPaint743(state);refresh.onclick=()=>void watchHistoryLoad743(state,false,true);more.onclick=()=>void watchHistoryLoad743(state,true);void watchHistoryLoad743(state,false);
}
function watchHistoryPaint743(s){
 const now=Date.now();s.list.replaceChildren();let available=0;
 for(const r of s.rows){
  if(r.live===true)continue;const a=r.archive||{},fresh=Number.isSafeInteger(a.checkedAt)&&a.checkedAt<=now+30000&&now-a.checkedAt<=600000;
  const liveLink=s.p==='nico'?/^lv\d{5,15}$/.test(r.program)?'https://live.nicovideo.jp/watch/'+r.program:null:/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(r.program)?'https://kick.com/'+s.id+'/videos/'+r.program:null;
  if(!liveLink||r.url!==liveLink||!Number.isSafeInteger(r.startedAt)||r.startedAt<=0||r.startedAt>now+30000)continue;
  const playable=fresh&&(s.p==='kick'?a.kind==='kick-vod'&&a.state==='public-vod':a.kind==='nico-timeshift'&&a.state==='available-period'&&Number.isSafeInteger(a.until)&&a.until>now);
  if(playable)available++;if(s.filter.value==='available'&&!playable)continue;
  const row=el('article',null,'watch-history-row743'),thumb=el('div',null,'watch-history-thumb746'),body=el('div'),title=el('b',safeText(r.title,300)||'番組タイトル未取得'),date=el('p',editorialTime(r.startedAt)+' 開始'+(Number.isSafeInteger(r.endedAt)&&r.endedAt>=r.startedAt&&r.endedAt<=now?' ／ '+editorialTime(r.endedAt)+' 終了':''),'muted');
  body.append(title,date);let label=playable?(s.p==='kick'?'公式公開VOD':'公式タイムシフト・公開期間内'):'公開状態未確認';
  if(!playable&&s.p==='nico'&&a.kind==='nico-timeshift'){if(Number.isSafeInteger(a.until)&&a.until<=now||a.state==='expired'&&fresh)label='公開終了';else if(fresh&&a.state==='no-timeshift')label='公式履歴のみ';else if(fresh&&a.state==='scheduled')label='公開前・予約確認';}
  const note=el('small',label+(s.p==='nico'&&Number.isSafeInteger(a.until)?' ｜ 視聴期限 '+editorialTime(a.until):'')+(a.loginRequired?' ｜ ログイン条件あり':'')+(a.reservationRequired?' ｜ 予約条件あり':'')+(a.memberOnly?' ｜ 会員限定':''));body.append(note);
  const link=el('a',playable?(s.p==='kick'?'▶ 公式VODを見る':'▶ 公式タイムシフトを見る'):'公式番組ページ ↗','refresh');link.href=liveLink;link.target='_blank';link.rel='noopener noreferrer';link.title='公式プレイヤーを別タブで開く（サイト内への中継・保存なし）';
  thumb.append(el('span','サムネイル未取得'));const imgUrl=watchHistoryThumb746(r,s.p);if(imgUrl){const img=el('img');img.src=imgUrl;img.loading='lazy';img.decoding='async';img.alt='公式番組サムネイル';img.referrerPolicy='no-referrer';img.onerror=()=>img.remove();thumb.append(img);}if(playable){const a=el('a',null,'watch-history-thumb-link746');a.href=liveLink;a.target='_blank';a.rel='noopener noreferrer';a.setAttribute('aria-label','公式プレイヤーで過去の配信を見る');a.append(thumb,el('span','▶','watch-history-play746'));row.append(a);}else row.append(thumb);row.append(body,link);s.list.append(row);
 }
 rightText354(s.status,s.loaded?'取得済み '+s.rows.filter(r=>!r.live).length+'件 ／ 公式公開アーカイブ '+available+'件（視聴条件あり）'+(s.checkedAt?' ｜ '+editorialTime(s.checkedAt)+' 更新':'')+(s.stale?'・前回取得分':''):'公式の公開履歴を取得中…');
 if(!s.list.children.length&&s.loaded)s.list.append(el('p','条件に一致する公式公開履歴はありません。','muted'));
 s.more.hidden=!s.hasNext;
}
async function watchHistoryLoad743(s,older,refresh=false){
 if(watchHistory743!==s||s.ctrl||document.hidden||older&&!s.hasNext)return;const ctrl=new AbortController();s.ctrl=ctrl;s.refresh.disabled=s.more.disabled=true;if(!s.loaded)rightText354(s.status,'公式の公開履歴を取得中…');
 const offset=older?s.offset:0,query=new URLSearchParams({platform:s.p,id:s.p==='nico'?s.id:'s'+s.id,offset:String(offset),view:'watch'});if(s.p==='kick')query.set('slug',s.id);if(refresh&&!older)query.set('refresh','1');
 try{const res=await fetch('/api/creator-official-history?'+query,{cache:'no-store',signal:AbortSignal.any([ctrl.signal,AbortSignal.timeout(20000)])}),d=await res.json();if(watchHistory743!==s||ctrl.signal.aborted)return;
  const expected=s.p==='nico'?'ニコニコ公式公開番組履歴':'Kick公式公開VOD一覧（公開中のみ）';if(!res.ok||d?.status!=='ok'||d.source!==expected||!Array.isArray(d.rows)||d.rows.length>100)throw Error('history');
  const map=new Map((older?s.rows:[]).map(row=>[row.program,row]));for(const row of d.rows)if(row&&typeof row.program==='string')map.set(row.program,row);s.rows=[...map.values()].slice(0,300);s.offset=offset+20;s.hasNext=s.p==='nico'&&d.hasNext===true&&s.rows.length<300;s.loaded=true;s.checkedAt=Number.isSafeInteger(d.checkedAt)?d.checkedAt:0;s.stale=d.stale===true;watchHistoryPaint743(s);
 }catch{if(watchHistory743===s&&!ctrl.signal.aborted)rightText354(s.status,s.loaded?'公式履歴の更新待ち・前回取得分':'公式履歴を取得できません。公式プロフィールの履歴をご確認ください。');}
 finally{if(s.ctrl===ctrl){s.ctrl=null;s.nextAt=Date.now()+120000;s.refresh.disabled=s.more.disabled=false;}}
}

// Favorites are the same browser-local keys as the ranking and TV home.
const FAVORITE748='kanachin-ranking-favorites-v1',META748='kanachin-watch-favorite-meta-v1';
let viewerFavoriteButtons748=[];
function favoritePaint748(b){
 if(!b||!b.dataset.key748){if(b)b.hidden=true;return;}
 try{const keys=watchFavoriteKeys744(JSON.parse(localStorage.getItem(FAVORITE748)||'[]')),meta=watchFavoriteMeta744(JSON.parse(localStorage.getItem(META748)||'{}'),keys),active=keys.includes(b.dataset.key748),m=meta[b.dataset.key748];b.hidden=false;b.disabled=false;b.setAttribute('aria-pressed',String(active));rightText354(b,active?'★ お気に入り':'☆ お気に入り');b.title=active&&m?.kickId&&b.dataset.uid748&&m.kickId!==b.dataset.uid748?'登録時のIDと異なります。解除のみ可能です。':active?'お気に入りを解除':'お気に入りに登録';}catch{b.hidden=false;b.disabled=true;rightText354(b,'お気に入り未取得');}
}
function favoriteSet748(b,identity,name){
 if(!b)return;b.dataset.key748=identity?.key||'';b.dataset.uid748=identity?.kickId||'';b.dataset.name748=safeText(name,100);favoritePaint748(b);
}
function favoriteButton748(){
 const b=el('button','☆ お気に入り','watch-favorite748');b.type='button';b.hidden=true;b.setAttribute('aria-pressed','false');viewerFavoriteButtons748.push(b);
 b.onclick=()=>{const key=b.dataset.key748;if(!watchFavoriteKeys744([key]).length)return;try{let keys=watchFavoriteKeys744(JSON.parse(localStorage.getItem(FAVORITE748)||'[]')),meta=watchFavoriteMeta744(JSON.parse(localStorage.getItem(META748)||'{}'),keys);if(keys.includes(key)){keys=keys.filter(k=>k!==key);delete meta[key];}else{if(keys.length>=300){b.title='お気に入りは300件まで';return;}keys.push(key);meta[key]={name:b.dataset.name748||'',kickId:b.dataset.uid748||''};}localStorage.setItem(META748,JSON.stringify(watchFavoriteMeta744(meta,keys)));localStorage.setItem(FAVORITE748,JSON.stringify(keys));for(const x of viewerFavoriteButtons748)favoritePaint748(x);}catch{b.title='お気に入りを保存できませんでした。';}};
 return b;
}
window.addEventListener('storage',e=>{if(e.key===FAVORITE748||e.key===META748||e.key===null)for(const b of viewerFavoriteButtons748)favoritePaint748(b);});
function viewerMetaFresh748(s){const m=s?.viewerMeta748;if(!m||m.age+performance.now()-m.received>90000||performance.now()<m.received)return null;return m.data;}
function watchViewerIdentity748(r,p,verified){
 const s=siteWatchState347;if(!s||s.p!==p)return null;const m=viewerMetaFresh748(s),row=verified&&r?.id===s.id?r:null;
 if(p==='kick'){
  if(!validId(p,s.id)||!m&&!row)return null;const uid=watchFavoriteNumeric744(m?.userId||row?.kickOfficialId||row?.viewerBroadcasterId288);const ident=watchFavoriteIdentity744({p,id:s.id,kickOfficialId:uid});if(!ident)return null;
  return {key:ident.key,kickId:ident.kickId,name:safeText(m?.name||row?.name||s.name,100)||s.id,href:'https://kick.com/'+s.id,creatorHref:watchFavoriteHref744(ident.key),avatar:watchDirectoryAvatar604({id:s.id,kickOfficialId:uid,profilePicture:m?.profilePicture||row?.profilePicture||row?.publicProfile?.avatar||row?.avatar},p)};
 }
 const rk=row?creatorKey292(p,row):'',mk=m?.kind==='user'&&watchFavoriteNumeric744(m.userId)?'u'+m.userId:['official','channel'].includes(m?.kind)&&/^ch[1-9]\d{0,14}$/.test(m.channelId||'')?'c'+m.channelId.slice(2):'';
 if(rk&&mk&&rk!==mk)return null;const key=mk||rk;if(!key||!/^([uc])[1-9]\d{0,14}$/.test(key))return null;const uid=key.slice(1),user=key[0]==='u',identity=watchFavoriteIdentity744({p,id:s.id,kind:user?'user':m?.kind==='official'?'official':'channel',...(user?{userId:uid}:{channelId:'ch'+uid})});if(!identity)return null;
 return {key:identity.key,kickId:'',name:safeText(m?.name||row?.name||s.name,100)||s.id,href:user?'https://live.nicovideo.jp/watch/user/'+uid:'https://ch.nicovideo.jp/ch'+uid,creatorHref:watchFavoriteHref744(identity.key),avatar:user?'https://img.nicoprofile.nimg.jp/usericon/'+Math.floor(Number(uid)/10000)+'/'+uid+'.jpg':'https://secure-dcdn.cdn.nimg.jp/comch/channel-icon/64x64/ch'+uid+'.jpg'};
}
function watchViewerAvatar748(r,p,verified){return watchViewerIdentity748(r,p,verified)?.avatar||(r?accountAvatar(r,p):null);}
function watchViewerDecor748(r,p,now,verified){
 const v=siteWatch347,s=siteWatchState347;if(!v||!s)return;const identity=watchViewerIdentity748(r,p,verified);
 for(const a of [v.owner,v.avatar]){if(identity){a.href=identity.href;a.target='_blank';a.rel='noopener noreferrer';a.title=identity.name+' の公式配信サイトへ';}else{a.removeAttribute('href');a.removeAttribute('title');}}
 if(identity&&identity.name!==s.id){const label=siteWatchKind451({...s,providerKind:r?.providerKind||viewerMetaFresh748(s)?.kind||s.providerKind},p)+' ｜ '+identity.name;rightText354(v.owner,label+(s.clockUnavailable739?' ｜ 放送確認中':verified||viewerMetaFresh748(s)?' ｜ ● 配信中':''));}
 favoriteSet748(v.favorite748,identity,identity?.name);watchViewerStats748();
}
function watchViewerStats748(){
 const v=siteWatch347,s=siteWatchState347;if(!v||!s)return;const m=viewerMetaFresh748(s),p=s.p,now=Date.now(),f=frames[p],r=(f?.entries||[]).find(x=>x.id===s.id),rowStart=typeof r?.startedAt==='number'?r.startedAt:Date.parse(r?.startedAt||''),verified=!!(r&&validFrame(f,now)&&!staleFrame(f,now)&&!r.held&&!r.stale&&r.live!==false&&(!s.verifiedStart357||rowStart===s.verifiedStart357));
 const rowAt=verified?(p==='kick'?(typeof r.viewerObservedAt287==='number'?r.viewerObservedAt287:Date.parse(r.viewerObservedAt287||'')):Date.parse(f.fetchedAt)):NaN;
 const directPrimary=m?(p==='kick'?nonneg(m.viewers):nonneg(m.visitors)):null,rowPrimary=verified?(p==='kick'?value(p,'viewers',r,now):nonneg(r.visitors)):null,primary=directPrimary!==null?directPrimary:rowPrimary,primaryAt=directPrimary!==null?m.observedAt:rowPrimary!==null&&Number.isFinite(rowAt)?rowAt:null;
 rightText354(v.primaryLabel,p==='kick'?(primary!==null?'同時視聴者（公式取得）':'同時視聴者（公式・未取得）'):'来場者（累計'+(directPrimary!==null?'・公式取得':rowPrimary!==null?'・取得分':'・未取得')+'）');rightText354(v.primaryValue,primary===null?'未取得':fmt(primary)+'人');v.primaryValue.title=primaryAt?'取得 '+editorialTime(primaryAt):'取得待ち';
 let commentAt=null;
 if(p==='nico'){const direct=m?nonneg(m.comments):null,fallback=verified?nonneg(r.comments):null,count=direct!==null?direct:fallback;commentAt=direct!==null?m.observedAt:fallback!==null&&Number.isFinite(rowAt)?rowAt:null;rightText354(v.commentLabel,'番組コメント（累計'+(direct!==null?'・公式取得':fallback!==null?'・取得分':'・未取得')+'）');rightText354(v.commentValue,count===null?'未取得':fmt(count)+'件');}
 else{const sample=s.sample748,age=sample?performance.now()-sample.received:Infinity,available=sample&&sample.start===s.verifiedStart357&&age>=0&&age+(sample.serverNow-sample.checkedAt)<=30000;const current=available?sample.serverNow+age:0,n=available?watchChatSource353.filter(r=>r.at>=current-30000&&r.at<=current+1000).length:0;rightText354(v.commentLabel,'チャット（直近30秒・取得分）');rightText354(v.commentValue,available&&(n||sample.evidence)?fmt(n)+'件':'未取得');if(available)commentAt=sample.checkedAt;}
 v.commentValue.title=commentAt?'取得 '+editorialTime(commentAt):'取得待ち';if(!v.realtimeStamp786){const at=el('p',null,'watch-realtime-stamp786');at.id='watchRealtimeStamp786';v.primaryValue.closest('.watch-stats355').after(at);v.realtimeStamp786=at;}v.obtainedValue.previousElementSibling.textContent='選局後の受信コメント';rightText354(v.realtimeStamp786,(primaryAt?'視聴情報 '+editorialTime(primaryAt):'視聴情報：未取得')+' ／ '+(commentAt?'コメント情報 '+editorialTime(commentAt):'コメント情報：未取得')+' JST・配信元公開取得分');
}
function watchViewerAccept748(d,serverNow,hasRows){
 const s=siteWatchState347;if(!s||d?.p!==s.p||d.id!==s.id||!Number.isSafeInteger(d.start)||d.start<=0||d.start>serverNow)return;
 if(s.viewerMeta748&&s.viewerMeta748.data.start!==d.start)s.viewerMeta748=null;if(s.sample748&&s.sample748.start!==d.start)s.sample748=null;
 const m=d.viewerMeta748;const freshMeta=!!(m&&m.start===d.start&&Number.isSafeInteger(m.observedAt)&&m.observedAt>=d.start&&m.observedAt<=serverNow+1000&&serverNow-m.observedAt<=90000);if(freshMeta)s.viewerMeta748={data:m,received:performance.now(),age:Math.max(0,serverNow-m.observedAt)};creatorCommentAccept773(s,freshMeta?m:null,d.start);sharedOrdinarySync770(s,d,serverNow);
 if(hasRows&&Number.isSafeInteger(d.checkedAt)&&Array.isArray(d.rows))s.sample748={received:performance.now(),serverNow,checkedAt:d.checkedAt,start:d.start,evidence:d.rows.length>0};
 const row=(frames[s.p]?.entries||[]).find(x=>x.id===s.id);siteWatchMeta355(row,s.p,Date.now());watchCreatorLink741();
}

function watchCreatorLink741(){const a=document.getElementById('watchCreatorLink741'),s=siteWatchState347;if(!a||!s||fixedCreator741)return;const row=(frames[s.p]?.entries||[]).find(r=>r.id===s.id);const f=frames[s.p],verified=!!(row&&validFrame(f,Date.now())&&!staleFrame(f,Date.now())&&!row.held&&!row.stale&&row.live!==false),identity=watchViewerIdentity748(row,s.p,verified),href=identity?.creatorHref||(s.p==='kick'?watchCreatorHref741({p:s.p,id:s.id}):null);a.hidden=!href;if(href){a.href=href;const target=watchCreatorTarget741(href);if(target)watchHistoryOpen743(target.p,target.id);}}
// Ordinary programme views only. Confirmed off-air state must not keep a player or chat running.
let watchProgramSuspended774=null,watchProgramRequest774=null,watchProgramDue774=0,watchProgramHardDue774=0,watchProgramCard774=null;
function watchProgramState774(d,p,id,now){
 const x=d?.programState774;if(d?.p!==p||d.id!==id||!x||x.p!==p||x.id!==id||!Number.isSafeInteger(x.checkedAt)||x.checkedAt>now+1000||now-x.checkedAt>90000)return null;
 if(p==='kick'){if(!['live','offline'].includes(x.state)||typeof x.creator?.uid!=='string'||!/^[1-9]\d{0,14}$/.test(x.creator.uid))return null;}
 else if(p!=='nico'||!['live','ended','scheduled'].includes(x.state))return null;
 if(x.state==='live'&&(!Number.isSafeInteger(x.start)||x.start<=0||x.start>x.checkedAt))return null;return x;
}
function watchProgramFixedHref774(x){
 if(x.p==='kick'&&validId('kick',x.id)&&/^[1-9]\d{0,14}$/.test(String(x.creator?.uid||'')))return '/KANACHINTV/creator/kick/'+x.id;
 if(x.p==='nico'){const c=x.creator;if(c?.kind==='user'&&/^[1-9]\d{0,14}$/.test(c.userId||'')&&!c.channelId)return '/KANACHINTV/watch/user/'+c.userId;if(['official','channel'].includes(c?.kind)&&/^ch[1-9]\d{0,14}$/.test(c.channelId||'')&&!c.userId)return '/KANACHINTV/creator/nico/c'+c.channelId.slice(2);}
 return null;
}
function watchProgramCancel774(){watchProgramRequest774?.abort();watchProgramRequest774=null;}
function watchProgramCardPaint774(x,unknown=false){
 if(!watchProgramCard774){const card=el('section',null,'watch-program-unavailable774');card.id='watchProgramUnavailable774';card.setAttribute('role','status');document.querySelector('.wrap').prepend(card);watchProgramCard774=card;}
 const card=watchProgramCard774,state=x.state==='ended'?'この番組は終了しました':x.state==='scheduled'?'放送開始前です':'現在放送していません',label=el('h1',unknown?'最新の放送状況を確認中':state),detail=el('p',unknown?'最新状態は未確認です。前回の公式確認：'+state:state+' ｜ 公式確認 '+editorialTime(x.checkedAt)),actions=el('div',null,'watch-program-actions774');const fixed=watchProgramFixedHref774(x);
 const back=el('a','放送中一覧へ');back.href='/KANACHINTV?platform='+x.p;actions.append(back);
 if(fixed){const a=el('a','配信者の固定視聴ページへ');a.href=fixed;actions.append(a);}
 if(x.state!=='ended'){const refresh=el('button','今すぐ確認','refresh');refresh.type='button';refresh.onclick=()=>void watchProgramPoll774(true);actions.append(refresh);detail.textContent+=' ｜ 放送開始を自動確認します。';}
 card.replaceChildren(label,detail,actions);card.hidden=false;
}
function watchProgramSuspend774(s,x){
 if(fixedCreator741||siteWatchState347!==s)return;
 const v=siteWatch347;watchProgramCancel774();sharedOrdinaryDetach770();creatorCommentDetach773();siteWatchCloseFrame347();siteWatchState347=null;if(v)v.panel.hidden=true;
 document.body.removeAttribute('data-site-watch-active347');if(watchHistory743){watchHistory743.ctrl?.abort();watchHistory743.box.remove();watchHistory743=null;}
 watchChatRoom353='';watchChatSession353='';watchChatSource353=[];watchChatSeen353.clear();watchChatCount355=0;watchChatRender353();
 watchStandalonePause721();nicoInlineHide935();watchProgramSuspended774={p:s.p,id:s.id,state:x};watchProgramDue774=Date.now()+30000;watchProgramCardPaint774(x);rightText354(document.getElementById('watchSelection721'),'放送状態 ｜ '+s.id);summonRelocate352();
}
function watchProgramTryAuto774(s){
 if(!fixedCreator741&&siteWatchState347===s&&s.directAuto774&&s.rankReady774&&s.programLive774&&!document.hidden&&!siteWatchFrame347&&siteWatchActive357){s.directAuto774=false;siteWatchStart347();}
}
function watchProgramStateAccept774(d,now){
 if(fixedCreator741||!siteWatchState347)return false;const s=siteWatchState347,x=watchProgramState774(d,s.p,s.id,now);
 if(x){if(x.state!=='live'){watchProgramSuspend774(s,x);return true;}const identity=s.p==='kick'?{userId:x.creator.uid}:x.creator||null;creatorCommentAccept773(s,identity,x.start);s.programLive774=true;sharedOrdinarySync770(s,d,now);watchProgramTryAuto774(s);return false;}
 // Older cached comment results can establish positive session evidence, never offline.
 if(d?.p===s.p&&d.id===s.id&&d.status==='ok'&&Number.isSafeInteger(d.start)&&d.start>0&&d.start<=now&&Number.isSafeInteger(d.checkedAt)&&d.checkedAt<=now+1000&&now-d.checkedAt<=30000){s.programLive774=true;watchProgramTryAuto774(s);}
 return false;
}
async function watchProgramPoll774(force=false){
 if(fixedCreator741||document.hidden||watchProgramRequest774||Date.now()<watchProgramHardDue774||!force&&Date.now()<watchProgramDue774)return;
 const suspended=watchProgramSuspended774,s=siteWatchState347,target=suspended||s;
 if(!target||suspended?.state.state==='ended'||!suspended&&watchChat353?.mode.value!=='own')return;
 watchProgramDue774=Date.now()+30000;const ctrl=new AbortController();watchProgramRequest774=ctrl;
 try{const res=await fetch('/api/viewer-comments?'+new URLSearchParams({platform:target.p,id:target.id,start:'auto',state:'1'}),{cache:'no-store',signal:AbortSignal.any([ctrl.signal,AbortSignal.timeout(14000)])}),d=await res.json();
  if(ctrl.signal.aborted||document.hidden||watchProgramRequest774!==ctrl||suspended&&watchProgramSuspended774!==suspended||!suspended&&siteWatchState347!==s)return;
  const now=Number.isSafeInteger(d.servedAt)?d.servedAt:Date.now(),x=res.ok?watchProgramState774(d,target.p,target.id,now):null;if(d?.source==='配信元の取得制限中'){watchProgramHardDue774=Date.now()+Math.max(45000,Math.min(60000,Number(d.refreshMs)||45000));watchProgramDue774=watchProgramHardDue774;}
  if(suspended){if(x?.state==='live'){watchProgramSuspended774=null;watchProgramCard774?.remove();watchProgramCard774=null;siteWatchOpen347({id:target.id,name:target.id,title:'選局した配信 '+target.id},target.p,true);watchProgramStateAccept774(d,now);}
   else if(x){suspended.state=x;watchProgramCardPaint774(x);}else watchProgramCardPaint774(suspended.state,true);}
  else if(x&&!watchProgramStateAccept774(d,now)){if(x.state==='live'){s.verifiedStart357=x.start;s.clockUnavailable739=false;s.clock739={start:x.start,end:target.p==='nico'&&Number.isSafeInteger(d.scheduledEnd)&&d.scheduledEnd>x.start?d.scheduledEnd:null,serverNow:now,observed:performance.now()};}watchViewerAccept748(d,now,false);}
 }catch{if(suspended&&watchProgramSuspended774===suspended&&!ctrl.signal.aborted&&!document.hidden)watchProgramCardPaint774(suspended.state,true);}finally{if(watchProgramRequest774===ctrl)watchProgramRequest774=null;}
}
// One player at a time: use the existing player lifecycle so comments remain selected.
function nicoInline935(){
 const s=siteWatchState347,v=siteWatch347;if(!s||s.p!=='nico'||!/^lv\d{5,15}$/.test(s.id)||!v||v.panel.hidden)return;
 if(siteWatchFrame347?.id==='nicoNativeFrame935'){v.stage.scrollIntoView({block:'nearest'});return;}
 siteWatchClosePlayer611();const frame=el('iframe');frame.id='nicoNativeFrame935';frame.title='KANACHINTV 独自映像プレーヤー（許可済みURL専用）';frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms');frame.setAttribute('allow','fullscreen; picture-in-picture');frame.setAttribute('allowfullscreen','');frame.referrerPolicy='no-referrer';frame.src='/KANACHINTV/nico-player?program='+encodeURIComponent(s.id)+'&embed=1';
 siteWatchFrame347=frame;siteWatchActive357=true;v.stage.replaceChildren(frame);v.availability.hidden=true;v.start.disabled=false;v.start.textContent='公式プレイヤーに戻る';v.start.onclick=()=>{v.start.onclick=siteWatchStart347;v.controlStatus.textContent='音量・画質・一時停止は公式プレイヤー内で操作してください。';siteWatchStart347();};v.status.textContent='独自プレーヤー：配信者・権利者の許可済み映像URLを入力してください。';v.controlStatus.textContent='映像の操作は独自プレーヤー内で行います。配信元コメントは選局中の番組のものです。';watchChatFrame353();v.stage.scrollIntoView({block:'start',behavior:'instant'});
}
function nicoInlineHide935(){document.getElementById('nicoInline935').hidden=true;document.getElementById('nicoNative934').hidden=true;}
function watchStandaloneSelection721(p,id){
 if(!fixedCreator741){watchProgramCancel774();watchProgramDue774=0;}
 if(!fixedCreator741&&sharedOrdinary770?.state!==siteWatchState347)sharedOrdinaryDetach770();if(!fixedCreator741&&creatorCommentBinding773&&creatorCommentBinding773.state!==siteWatchState347)creatorCommentDetach773();
 platform=p;document.body.dataset.platform=p;document.getElementById('watchBack721').href='/KANACHINTV?platform='+p;document.getElementById('watchRank731').href=rankingPlatformPath541(p);const native934=document.getElementById('nicoNative934');native934.hidden=p!=='nico';const inline935=document.getElementById('nicoInline935');inline935.hidden=p!=='nico';inline935.onclick=nicoInline935;if(p==='nico')native934.href='/KANACHINTV/nico-player?program='+encodeURIComponent(id);
 if(!fixedCreator741&&watchHistory743){watchHistory743.ctrl?.abort();watchHistory743.box.remove();watchHistory743=null;}const status=document.getElementById('watchSelection721');status.textContent=(p==='nico'?'ニコニコ':'Kick')+' ｜ 選局中 '+id+'（放送・視聴状態は公式の確認結果をご覧ください）';
 if(!fixedCreator741){history.replaceState(null,'','/KANACHINTV?'+new URLSearchParams({platform:p,id}));window.dispatchEvent(new Event('kanachintv-presence-pagechange'));}watchStandaloneClock739();if(!fixedCreator741){watchCreatorLink741();void watchStandaloneFrames721(p);}
}
function watchStandaloneClosed721(){
 nicoInlineHide935();
 if(!fixedCreator741){sharedOrdinaryDetach770();creatorCommentDetach773();watchProgramCancel774();watchProgramSuspended774=null;watchProgramCard774?.remove();watchProgramCard774=null;}
 const v=siteWatch347;watchChatRoom353='';watchChatSession353='';watchChatSource353=[];watchChatSeen353.clear();watchChatCount355=0;watchChatRender353();
 if(watchChat353){watchChat353.status.textContent='配信元コメント：番組選択後すぐ取得';watchChat353.source.removeAttribute('href');}
 if(v){v.primaryValue.textContent=v.commentValue.textContent='未取得';v.timing.textContent='開始：未取得 ／ 経過：未取得';v.address.value='';v.availability.hidden=true;v.avatar.replaceChildren();v.historyLink.hidden=true;}
 if(fixedCreator741){creatorClosed741=creatorKey741;return;}location.assign('/KANACHINTV?platform='+platform);
}
function watchStandalonePause721(){for(const x of watchStandalonePending721.values())x.controller.abort();watchStandalonePending721.clear();watchStandaloneDue721.clear();watchStandaloneDirectoryAbort721?.abort();watchDir422.token++;watchDir422.loading=false;watchDir422.at=0;}
function creatorSelect741(row,p){
 const key=row.id+'|'+row.startedAt;if(creatorKey741===key&&siteWatchState347){siteWatchRefresh347(Date.now());return;}
 if(siteWatchState347)siteWatchClose347();creatorRestore756();creatorKey741=key;creatorClosed741='';
 siteWatchOpen347(row,p,true);watchChatRoom353=creatorLocalRoom758();watchChatRender353();const v=siteWatch347;v.panel.before(creatorUi741.box);v.directory.hidden=true;v.address.closest('form').hidden=true;v.status.textContent='固定URLのまま番組情報を更新します。';if(watchCreatorAutoPlayback743&&!document.hidden)siteWatchStart347();else v.status.textContent='公式の視聴ボタンから開始できます。固定URLのまま番組情報を更新します。';
}
function creatorRow741(row,target){
 if(!row||row.live!==true||!validId(target.p,row.id)||typeof row.name!=='string'||typeof row.title!=='string'||!Number.isFinite(Date.parse(row.startedAt))||Date.parse(row.startedAt)>Date.now()+30000)return false;
 if(target.p==='kick')return row.id===target.id&&/^[1-9]\d{0,14}$/.test(String(row.kickOfficialId||''));
 return target.id[0]==='u'?row.providerKind==='user'&&'u'+row.userId===target.id&&!row.channelId:['channel','official'].includes(row.providerKind)&&'c'+String(row.channelId).replace(/^ch/,'')===target.id&&!row.userId;
}
// Keep the same genuine shared player shell in every fixed-page state. No
// programme identifier, media element or comment subscription is invented.
// Fixed creator local comments are a separate, bounded, tab-memory room.
// No programme ID is invented and no request is sent to either provider.
const CREATOR_COMMENT_STORE760='kanachin-tv-private-comments-v1',CREATOR_COMMENT_LIMIT760=180000;
let creatorCommentStorage760='ok',creatorCommentPendingClear760=false,creatorCommentBinding773=null,creatorCommentWatch773=false;
const creatorCommentStates773=new Map();
function creatorLocalRoom758(){return fixedCreator741?'fixed-creator|'+fixedCreator741.p+'|'+fixedCreator741.id:siteWatchState347?.commentCreator773?.room||'';}
function creatorCommentUid773(){return fixedCreator741?.p==='kick'?String(creatorUid741||''):String(siteWatchState347?.commentCreator773?.uid||'');}
function creatorCommentMatches773(entry){return !entry?.uid||entry.uid===creatorCommentUid773();}
function creatorCommentText760(value,max){return typeof value==='string'?value.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,max):'';}
function creatorCommentRead760(){
 let raw;try{raw=localStorage.getItem(CREATOR_COMMENT_STORE760);}catch{return {status:'blocked',rooms:[]};}
 if(raw===null)return {status:'ok',rooms:[]};
 if(raw.length>CREATOR_COMMENT_LIMIT760)return {status:'corrupt',rooms:[]};
 let d;try{d=JSON.parse(raw);}catch{return {status:'corrupt',rooms:[]};}
 if(d?.v!==1||!Array.isArray(d.rooms))return {status:'corrupt',rooms:[]};
 const rooms=new Map();let repaired=d.rooms.length>20;
 for(const x of d.rooms.slice(-20)){
  if(!x||typeof x.key!=='string'||!/^fixed-creator\|(?:nico\|[uc][1-9]\d{0,14}|kick\|[a-z0-9_-]{1,40})$/.test(x.key)||!Array.isArray(x.rows)){repaired=true;continue;}
  if(x.rows.length>50||rooms.has(x.key))repaired=true;
  const rows=[];for(const r of x.rows.slice(-50)){const body=creatorCommentText760(r?.body,80),nick=creatorCommentText760(r?.nick,32)||'名無し';if(r?.type!=='own'||!Number.isSafeInteger(r.at)||r.at<=0||r.at>Date.now()+300000||!body){repaired=true;continue;}rows.push({at:r.at,body,type:'own',nick});}
  const uid=x.key.startsWith('fixed-creator|kick|')&&typeof x.uid==='string'&&/^[1-9]\d{0,14}$/.test(x.uid)?x.uid:'';if(x.uid!=null&&!uid){repaired=true;continue;}rooms.delete(x.key);if(rows.length)rooms.set(x.key,{key:x.key,rows,...(uid?{uid}:{})});
 }
 return {status:repaired?'repaired':'ok',rooms:[...rooms.values()]};
}
function creatorLocalPaint758(){watchChatRender353();if(siteWatch347?.panel.dataset.waiting756==='true')rightText354(siteWatch347.obtainedValue,'未取得');}
function creatorCommentStatus760(status,clearFailed=false){
 creatorCommentStorage760=status;const c=watchChat353;if(!c?.storageLabel760)return;
 rightText354(c.storageLabel760,status==='identity'?'公式アカウントの照合待ち・以前の保存履歴は共有しません。このタブ内のみ。':clearFailed?'消去をブラウザー保存に反映できません。再読み込みで以前の保存分が戻る場合があります。':status==='blocked'?'ブラウザーに保存できません。このタブ内だけに残ります。':status==='corrupt'?'保存データを読み込めません。新しい投稿から保存します。':status==='repaired'?'一部の保存データを除外しました。正常な独自コメントのみ表示。':'独自コメント：このブラウザー内に保存（配信者ごと50件・最大20配信者）');
}
function creatorCommentMemory760(room,rows){watchChatRooms353.delete(room);if(rows.length)watchChatRooms353.set(room,rows.slice(-50));while(watchChatRooms353.size>20)watchChatRooms353.delete(watchChatRooms353.keys().next().value);}
function creatorCommentHydrate760(){const room=creatorLocalRoom758(),data=creatorCommentRead760();if(!room||watchChatRoom353!==room)return;
 const entry=data.rooms.find(x=>x.key===room);if(!creatorCommentMatches773(entry)){if(!fixedCreator741){creatorCommentDetach773(true);return;}creatorCommentMemory760(room,[]);creatorCommentStatus760('identity');creatorLocalPaint758();return;}
 if(creatorCommentPendingClear760){creatorCommentStatus760('blocked',true);creatorLocalPaint758();return;}
 if(data.status==='ok'||data.status==='repaired')creatorCommentMemory760(room,entry?.rows||[]);
 // Associate legacy fixed-URL records only after the exact public account has been confirmed.
 const uid=creatorCommentUid773();if(entry&&uid&&!entry.uid){try{entry.uid=uid;const serialized=JSON.stringify({v:1,rooms:data.rooms});if(serialized.length<=CREATOR_COMMENT_LIMIT760)localStorage.setItem(CREATOR_COMMENT_STORE760,serialized);}catch{}}
 creatorCommentStatus760(data.status);creatorLocalPaint758();}
function creatorCommentCommit760(row,clear=false){
 const room=creatorLocalRoom758();if(!room)return;if(clear)creatorCommentPendingClear760=true;const data=creatorCommentRead760(),memory=watchChatRooms353.get(room)||[],entry=data.rooms.find(x=>x.key===room),uid=creatorCommentUid773(),readable=data.status==='ok'||data.status==='repaired';
 if(!creatorCommentMatches773(entry)){if(!fixedCreator741){creatorCommentDetach773(true);return false;}creatorCommentMemory760(room,clear?[]:[...memory,row].slice(-50));creatorCommentStatus760('identity');creatorLocalPaint758();return;}
 let current=creatorCommentPendingClear760?memory:readable?data.rooms.find(x=>x.key===room)?.rows||[]:memory;
 if(readable&&creatorCommentStorage760==='blocked'&&!clear&&!creatorCommentPendingClear760){const seen=new Set(current.map(r=>JSON.stringify([r.at,r.nick,r.body])));current=[...current,...memory.filter(r=>!seen.has(JSON.stringify([r.at,r.nick,r.body])))].sort((a,b)=>a.at-b.at);}
 const rows=clear?[]:[...current,row].slice(-50);creatorCommentMemory760(room,rows);
 if(data.status==='blocked')creatorCommentStatus760('blocked',creatorCommentPendingClear760);
 else try{const rooms=data.rooms.filter(x=>x.key!==room);if(rows.length)rooms.push({key:room,rows,...(uid?{uid}:{})});while(rooms.length>20)rooms.shift();let raw=JSON.stringify({v:1,rooms});while(raw.length>CREATOR_COMMENT_LIMIT760&&rooms.length>1){rooms.shift();raw=JSON.stringify({v:1,rooms});}if(raw.length>CREATOR_COMMENT_LIMIT760)throw Error('size');if(rooms.length)localStorage.setItem(CREATOR_COMMENT_STORE760,raw);else localStorage.removeItem(CREATOR_COMMENT_STORE760);creatorCommentPendingClear760=false;creatorCommentStatus760('ok');}catch{creatorCommentStatus760('blocked',creatorCommentPendingClear760);}
 creatorLocalPaint758();
}
function creatorCommentDetach773(conflict=false){
 const c=watchChat353,v=siteWatch347,state=siteWatchState347,old=creatorCommentBinding773;if(fixedCreator741)return;
 if(old){creatorCommentStates773.set(old.room,{status:creatorCommentStorage760,pending:creatorCommentPendingClear760});while(creatorCommentStates773.size>20)creatorCommentStates773.delete(creatorCommentStates773.keys().next().value);if(c){c.form.onsubmit=old.submit;if(old.clear)old.clear.onclick=old.clearFn;if(old.note)rightText354(old.note,old.noteText);c.storageLabel760?.remove();delete c.storageLabel760;}creatorCommentBinding773=null;}
 if(state){if(conflict)state.commentConflict773=true;delete state.commentCreator773;watchChatRoom353=state.p+'|'+state.id;}creatorCommentPendingClear760=false;creatorCommentStorage760='ok';if(v&&c)creatorLocalPaint758();
}
function creatorCommentAccept773(s,m,liveStart){
 if(fixedCreator741||siteWatchState347!==s)return;
 if(!m){if(s.commentCreator773&&s.commentCreator773.start!==liveStart)creatorCommentDetach773();return;}
 if(s.commentConflict773)return;
 let room='',uid='';
 if(s.p==='kick'&&validId('kick',s.id)&&typeof m.userId==='string'&&/^[1-9]\d{0,14}$/.test(m.userId)&&!m.channelId){room='fixed-creator|kick|'+s.id;uid=m.userId;}
 if(s.p==='nico'&&/^lv\d{5,15}$/.test(s.id)){
  if(m.kind==='user'&&typeof m.userId==='string'&&/^[1-9]\d{0,14}$/.test(m.userId)&&!m.channelId)room='fixed-creator|nico|u'+m.userId;
  else if(['channel','official'].includes(m.kind)&&typeof m.channelId==='string'&&/^ch[1-9]\d{0,14}$/.test(m.channelId)&&!m.userId)room='fixed-creator|nico|c'+m.channelId.slice(2);
 }
 if(!room){if(s.commentCreator773&&s.commentCreator773.start!==liveStart)creatorCommentDetach773();return;}
 const prior=s.commentCreator773;if(prior&&(prior.room!==room||prior.uid!==uid)){creatorCommentDetach773(true);return;}
 const entry=creatorCommentRead760().rooms.find(x=>x.key===room);if(entry?.uid&&entry.uid!==uid){creatorCommentDetach773(true);return;}
 s.commentCreator773={room,uid,start:liveStart};if(prior&&watchChatRoom353===room&&creatorCommentBinding773?.room===room)return;
 watchChatRoom353=room;creatorCommentSetup760();
}
function creatorCommentSetup760(){
 const c=watchChat353,v=siteWatch347,room=creatorLocalRoom758();if(!c||!v||!room||c.storageLabel760)return;
 const notes=c.box.querySelectorAll('.watch-chat-note353'),note=notes[notes.length-1],clear=c.box.querySelector('.watch-post-options355 button');
 creatorCommentBinding773={room,state:siteWatchState347,submit:c.form.onsubmit,clear,clearFn:clear?.onclick,note,noteText:note?.textContent||''};
 const saved=creatorCommentStates773.get(room);creatorCommentStorage760=saved?.status||'ok';creatorCommentPendingClear760=saved?.pending||false;
 const label=el('p',null,'watch-chat-note353');label.id='creatorCommentStorage760';label.setAttribute('role','status');c.status.after(label);c.storageLabel760=label;
 if(note)rightText354(note,'独自コメントは同じ配信者の固定視聴・番組視聴で、このブラウザー内のみ共有。ほかの閲覧者や配信元には送信されません。配信元コメントは閲覧専用・公開取得分。');
 if(clear)clear.onclick=()=>{if(!v.panel.hidden&&watchChatRoom353===room&&creatorLocalRoom758()===room)creatorCommentCommit760(null,true);};
 c.form.onsubmit=e=>{e.preventDefault();if(v.panel.hidden||(!siteWatchState347&&v.panel.dataset.waiting756!=='true')||creatorLocalRoom758()!==room||watchChatRoom353!==room||c.mode.value==='source')return;const body=creatorCommentText760(c.input.value,80);if(!body)return;const row={at:Date.now(),body,type:'own',nick:creatorCommentText760(c.name.value,32)||'名無し'};if(creatorCommentCommit760(row)===false){c.form.onsubmit?.(e);return;}c.input.value='';rightText354(c.count,'0 / 80');if(siteWatchState347)watchChatFlowOne353(row);};
 watchChatRoom353=room;creatorCommentHydrate760();if(!creatorCommentWatch773){creatorCommentWatch773=true;window.addEventListener('storage',e=>{if((e.key===CREATOR_COMMENT_STORE760||e.key===null)&&creatorLocalRoom758())creatorCommentHydrate760();});}
}
function creatorLocalWaiting758(){
 const c=watchChat353,v=siteWatch347,room=creatorLocalRoom758();if(!c||!v||!room)return;
 watchChatRoom353=room;creatorCommentSetup760();
 if(!c.waiting758){
  const clear=c.box.querySelector('.watch-post-options355 button');c.waiting758={mode:c.mode.onchange,options:[...c.mode.options].map(o=>[o,o.disabled])};
  for(const option of c.mode.options)option.disabled=option.value!=='own';
  c.mode.disabled=false;const own=c.tabs.querySelector('[data-chat-mode355=own]');if(own)own.disabled=false;
  c.mode.onchange=()=>{c.mode.value='own';c.waiting758.mode?.();creatorLocalPaint758();rightText354(c.status,'KANACHINTV独自コメント：配信元の取得停止');};
  c.mode.value='own';c.mode.onchange();
  for(const x of [c.name,c.input,c.submit,c.auto,clear])if(x)x.disabled=false;
 }
 rightText354(c.status,'KANACHINTV独自コメント：配信元の取得停止');rightText354(c.flowStatus,'流し表示：放送中のみ');creatorLocalPaint758();
}
function creatorLocalRestore758(){const c=watchChat353,w=c?.waiting758;if(!w)return;c.mode.onchange=w.mode;for(const [option,disabled] of w.options)option.disabled=disabled;c.waiting758=null;}
function creatorRestore756(){const v=siteWatch347,b=watchBar739;if(!v||v.panel.dataset.waiting756!=='true')return;delete v.panel.dataset.waiting756;for(const [control,disabled] of v.waitingControls756||[])control.disabled=disabled;v.waitingControls756=null;creatorLocalRestore758();b.full.onclick=b.fullHandler;watchChat353?.source.removeAttribute('aria-disabled');v.official.textContent='公式サイトで見る ↗';delete v.avatar.dataset.key;if(document.fullscreenElement===v.stage)void document.exitFullscreen?.().catch(()=>{});}
function creatorStage754(u,state,message){
 const v=siteWatchPanel347(),b=watchBar739;if(!v||!b)return;
 u.stage.dataset.state=state;u.stage.setAttribute('aria-label',message);rightText354(u.stageLabel,message);
 if(state==='live'&&siteWatchState347){creatorRestore756();return;}
 if(state==='live'){u.stage.dataset.state='unknown';u.stage.setAttribute('aria-label','放送中の番組を選択してください');rightText354(u.stageLabel,'放送中の番組を選択してください');}
 if(v.panel.previousElementSibling!==u.box)v.panel.before(u.box);v.panel.hidden=false;v.directory.hidden=true;v.address.closest('form').hidden=true;v.availability.hidden=true;
 if(v.panel.dataset.waiting756!=='true'){
  v.panel.dataset.waiting756='true';const controls=[v.start,v.officialPop,b.stop,v.panel.querySelector('.site-watch-head347 button'),v.panel.querySelector('.watch-program-foot355 button'),...[...v.chatColumn.querySelectorAll('button,input,select')].filter(x=>!x.closest('#tvSharedChat763'))].filter(Boolean);
  v.waitingControls756=controls.map(x=>[x,x.disabled]);for(const c of controls)c.disabled=true;
  b.full.onclick=()=>{if(document.fullscreenElement===v.stage){void document.exitFullscreen?.();return;}v.stage.requestFullscreen?.().catch(()=>rightText354(v.controlStatus,'全画面にできません。'));};
 }
 v.start.disabled=true;v.start.textContent='公式プレイヤーを開く';v.officialPop.hidden=fixedCreator741.p!=='nico';v.pop.hidden=true;v.dedicated.hidden=true;v.official.href=u.name.href;v.official.textContent='公式プロフィール ↗';v.official.hidden=false;v.historyLink.hidden=true;
 v.owner.textContent=u.name.textContent.replace(/ の専用視聴ページ$/,'');v.owner.href=u.name.href;v.owner.target='_blank';v.owner.rel='noopener noreferrer';v.avatar.href=u.name.href;v.avatar.target='_blank';v.avatar.rel='noopener noreferrer';const avatarKey='fixed-waiting:'+String(u.avatar.dataset.src||'');if(v.avatar.dataset.key!==avatarKey){v.avatar.dataset.key=avatarKey;v.avatar.replaceChildren(...[...u.avatar.childNodes].map(n=>n.cloneNode(true)));}
 favoriteSet748(v.favorite748,u.favorite.dataset.key748?{key:u.favorite.dataset.key748,kickId:u.favorite.dataset.uid748}:null,u.favorite.dataset.name748||v.owner.textContent);
 rightText354(v.title,u.stageLabel.textContent);rightText354(v.status,u.stageLabel.textContent);rightText354(v.primaryValue,'未取得');rightText354(v.commentValue,'未取得');rightText354(v.obtainedValue,'未取得');if(v.realtimeStamp786)rightText354(v.realtimeStamp786,'放送休止中・配信元の視聴情報とコメントは未取得');rightText354(v.timing,'開始：未取得 ／ 経過：未取得');rightText354(v.controlStatus,'公式視聴・配信元コメントは放送確認待ちです。KANACHINTV独自コメントは利用できます。');rightText354(v.note,'映像・音声はありません。');
 if(watchChat353){watchChat353.source.removeAttribute('href');watchChat353.source.setAttribute('aria-disabled','true');creatorLocalWaiting758();}
 if(u.stage.parentElement!==v.stage)v.stage.replaceChildren(u.stage);u.stage.hidden=false;watchStandaloneClock739();
}
function creatorBanner759(u,d){
 const b=d.channelBanner759,id=String(b?.channelId||''),raw=b?.url;
 let safe='';if(d.p==='kick'&&/^[1-9]\d{0,14}$/.test(id)&&typeof raw==='string'&&raw.length<=350){try{const x=new URL(raw);if(x.protocol==='https:'&&x.hostname==='files.kick.com'&&!x.username&&!x.password&&!x.port&&!x.search&&!x.hash&&x.href===raw&&new RegExp('^/images/channel/'+id+'/banner_image/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?:\\.(?:jpe?g|png|webp|avif))?$','i').test(x.pathname))safe=raw;}catch{}}
 if(!u.banner||u.banner.dataset.src===safe)return;
 u.banner.dataset.src=safe;u.banner.replaceChildren();u.banner.hidden=true;
 if(!safe)return;const img=el('img');img.alt='Kick公式チャンネルバナー';img.referrerPolicy='no-referrer';img.decoding='async';
 img.onload=()=>{if(u.banner.dataset.src===safe&&img.isConnected)u.banner.hidden=false;};img.onerror=()=>{if(img.isConnected){img.remove();u.banner.hidden=true;}};u.banner.append(img);img.src=safe;
}
function creatorAboutRender761(u,d){
 if(!u.about||d.p!=='kick')return;const a=d.creatorAbout761,body=u.about.querySelector('.creator-about-bio761'),links=u.about.querySelector('.creator-about-links761'),stamp=u.about.querySelector('.creator-about-stamp761');
 if(!a||typeof a.bio!=='string'||!Array.isArray(a.links)){rightText354(body,'公開プロフィールの概要は未取得です。');links.replaceChildren();rightText354(stamp,'Kick公式ページで確認できます。');return;}
 const bio=a.bio.replace(/\r\n?/g,'\n').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,1000);rightText354(body,bio||'公式プロフィールに公開の自己紹介文はありません。');
 links.replaceChildren();const defs={twitter:['X','https://x.com/',/^[A-Za-z0-9_]{1,15}$/],instagram:['Instagram','https://www.instagram.com/',/^[A-Za-z0-9_][A-Za-z0-9_.]{0,29}$/],youtube:['YouTube','https://www.youtube.com/@',/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,39}$/],tiktok:['TikTok','https://www.tiktok.com/@',/^[A-Za-z0-9_][A-Za-z0-9_.]{0,23}$/],facebook:['Facebook','https://www.facebook.com/',/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,79}$/]};const seen=new Set();
 for(const x of a.links.slice(0,5)){if(!Object.hasOwn(defs,x?.service)||typeof x.handle!=='string'||seen.has(x.service))continue;const [label,base,pattern]=defs[x.service];if(!pattern.test(x.handle))continue;seen.add(x.service);const link=el('a',label+'  @'+x.handle+' ↗','creator-about-link761');link.href=(x.service==='youtube'&&/^UC[A-Za-z0-9_-]{22}$/.test(x.handle)?'https://www.youtube.com/channel/':base)+encodeURIComponent(x.handle);link.target='_blank';link.rel='noopener noreferrer';link.referrerPolicy='no-referrer';links.append(link);}
 rightText354(stamp,'Kick公式プロフィール掲載情報 ｜ '+editorialTime(d.checkedAt)+' 確認');
}
const hostStart801=Date.parse('2026-12-31T12:00:00+09:00'),hostEnd801=Date.parse('2027-01-02T00:00:00+09:00'),hostSeason801=hostStart801-172800000,hostDisplayEnd901=Date.parse('2027-01-01T13:41:28+09:00');
let hostEvent801=null;
const hostStages801={broadcast:'公式企画配信開始（出発・進行未確認）',started:'開始確認',walking:'移動中の公表',rest:'休憩の公表',arrived:'到着の公表',finished:'終了確認',canceled:'中止の公表',stopped:'中断の公表'};
const hostAreas801=new Set(['湯沢町','南魚沼市','魚沼市','小千谷市','長岡市','新潟県中越地域','新潟県内']);
const hostStations801={'54841':'湯沢','54676':'十日町（近隣参考）','54616':'小出','54501':'長岡'};
function hostPanel801(box,t){
 if(t.p!=='kick'||t.id!=='yokoyamamidori')return;
 const panel=el('section',null,'creator-event801');panel.id='creatorEvent801';panel.hidden=true;panel.setAttribute('aria-label','地獄の極寒ニートウォーキング企画情報');
 const title=el('h2','地獄の極寒ニートウォーキング｜企画情報'),clock=el('strong','開始予定まで確認中','creator-event-clock801'),schedule=el('p','12月31日12:00 JST 開始予定・1月1日23:59 JST ゴール期限'),route=el('p','予定経路：越後湯沢駅 → 六日町駅 → 小出駅 → 長岡駅');
 const grid=el('div',null,'creator-event-grid801'),progress=el('article'),weather=el('article'),phase=el('p','開催前・公式公表待ち'),observed=el('small','公式公表・確認時刻：未取得'),reference=el('p','','muted'),temps=el('p','開催期間中に取得します'),forecast=el('p','天気予報：未取得'),stamp=el('small','気象確認時刻：未取得');
 reference.id='walkReferenceProgress830';reference.hidden=true;progress.append(el('h3','主催の公表・企画全体'),phase,observed,reference);weather.append(el('h3','気象庁｜予定地域の気象'),temps,forecast,stamp);grid.append(progress,weather);
 const links=el('div',null,'creator-event-links801');for(const pair of [['KANACHINTV マルチLIVE視聴','/KANACHINTV/kick-walking-2026'],['企画特設・公式情報・地図','/rankings/kick-walking-2026']]){const a=el('a',pair[0]+' ↗');a.href=pair[1];links.append(a);}
 panel.append(title,schedule,clock,route,grid,el('small','主催者が公開した企画全体の進行、固定観測所の気温・予報です。配信者個人の現在地や行動は示しません。独自速報は提供情報で、主催公式発表ではありません。表示時刻は提供時刻です。'),links);box.append(panel);
 hostEvent801={panel,clock,phase,observed,reference,referenceReceivedAt:0,referenceKind839:'',temps,forecast,stamp,proofAt:0,proofStatus:'',proofStart:0,broadcastAt:0,broadcastStop:0,broadcastStopReason:'',event:null,eventCheck:0,eventError:false,eventDue:0,eventCtrl:null,weather:null,weatherError:false,weatherDue:0,weatherCtrl:null,attempted:false};
}
function hostAbort801(){const h=hostEvent801;if(!h)return;h.eventCtrl?.abort();h.weatherCtrl?.abort();h.eventCtrl=null;h.weatherCtrl=null;}
function hostRevoke801(){const h=hostEvent801;if(!h)return;h.proofAt=0;h.panel.hidden=true;hostAbort801();}
function hostAccept801(d){if(!hostEvent801)return;if(d.uid!=='56511144'||d.source!=='Kick公式公開チャンネル'){hostRevoke801();return;}hostEvent801.proofAt=d.checkedAt;hostEvent801.proofStatus=d.status;hostEvent801.proofStart=d.rows?.length===1?Date.parse(d.rows[0].startedAt||''):0;hostTick801();}
function hostEventActive801(h,now){
 return !document.hidden&&h.proofAt>0&&h.proofAt<=now+30000&&now-h.proofAt<=90000&&now>=hostStart801&&now<hostDisplayEnd901&&!['finished','canceled','stopped'].includes(h.event?.stage);
}
function hostDistanceValid845(doc,now){const r=doc?.distanceProgress,reference=r?.kind==='user-event-distance-reference'&&r.source==='user-provided-unverified'&&r.totalTenths===770&&r.plannedTenths===770;if((!reference&&(r?.kind!=='official-event-distance-display'||r.source!=='https://kickers.tokyo/news/122'))||!Number.isSafeInteger(r.coveredTenths)||!Number.isSafeInteger(r.totalTenths)||r.totalTenths<=0||r.totalTenths>10000||r.coveredTenths<0||r.coveredTenths>r.totalTenths||!Number.isSafeInteger(r.checkedAt)||r.checkedAt<hostStart801||r.checkedAt>=hostEnd801||r.checkedAt>now)return null;const planned=r.plannedTenths===770?770:r.totalTenths;return {reference,coveredTenths:r.coveredTenths,totalTenths:planned,officialTotalTenths:r.totalTenths,planned:r.plannedTenths===770,checkedAt:r.checkedAt,percent:Math.min(100,Math.round(r.coveredTenths/planned*1000)/10)};}
function hostEventValid801(d,now){
 if(d?.status!=='ok'||d.start!==hostStart801||d.end!==hostEnd801||!Array.isArray(d.updates))return undefined;
 const e=d.latest;if(e===null)return null;
 if(!Object.hasOwn(hostStages801,e?.stage||'')||!Number.isSafeInteger(e.reportedAt)||!Number.isSafeInteger(e.confirmedAt)||e.reportedAt<Date.parse('2026-12-17T00:00:00+09:00')||e.reportedAt>now+30000||e.confirmedAt<e.reportedAt||e.confirmedAt>now+30000)return undefined;
 return {stage:e.stage,area:e.stage!=='broadcast'&&hostAreas801.has(e.area)?e.area:null,at:e.reportedAt,confirmed:e.confirmedAt};
}
async function hostLoad801(h,kind){
 const now=Date.now(),isEvent=kind==='event',ctrlName=isEvent?'eventCtrl':'weatherCtrl',due=isEvent?'eventDue':'weatherDue';
 if(hostEvent801!==h||!hostEventActive801(h,now)||h[ctrlName]||now<h[due]||!isEvent&&!h.attempted)return;
 const c=new AbortController();h[ctrlName]=c;h[due]=now+(isEvent?30000:300000);
 try{
  const res=await fetch(isEvent?'/api/kick-walking-2026':'/api/kick-walking-weather',{cache:'no-store',signal:AbortSignal.any([c.signal,AbortSignal.timeout(15000)])}),d=res.ok?await res.json():null,t=Date.now();
  if(hostEvent801!==h||h[ctrlName]!==c||c.signal.aborted||!hostEventActive801(h,t))return;
  if(isEvent){const e=hostEventValid801(d,t);if(e===undefined||h.event&&(!e||e.at<h.event.at||e.at===h.event.at&&e.confirmed<h.event.confirmed))throw Error('event');h.event=e;const broadcasts=d.updates.filter(r=>r?.stage==='broadcast'&&r.source==='https://kick.com/yokoyamamidori'&&r.area===null&&Number.isSafeInteger(r.reportedAt)&&Number.isSafeInteger(r.confirmedAt)&&r.reportedAt>0&&r.reportedAt<=r.confirmedAt&&r.confirmedAt<=t);if(broadcasts.length===1)h.broadcastAt=broadcasts[0].reportedAt;const ref=d.referenceProgress;h.referenceReceivedAt=['katsuki-retired-reference','checkpoint-reference','pass-reference','route-pass-reference','wide-rest-reference','rest-reference','resume-reference','finish-reference'].includes(ref?.kind)&&ref.source==='user-provided-unverified'&&Number.isSafeInteger(ref.receivedAt)&&ref.receivedAt>=hostStart801&&ref.receivedAt<=t&&ref.receivedAt<hostEnd801?ref.receivedAt:0;h.referenceKind839=h.referenceReceivedAt?ref.kind:'';const dp=hostDistanceValid845(d,t);if(dp&&(!h.distance845||dp.checkedAt>=h.distance845.checkedAt))h.distance845=dp;h.eventCheck=t;h.eventError=false;}
  else{if(!d||!['ok','partial'].includes(d.status)||!Number.isSafeInteger(d.checkedAt)||d.checkedAt>t+300000||t-d.checkedAt>300000)throw Error('weather');h.weather=d;h.weatherError=false;}
 }catch{if(h[ctrlName]===c&&!c.signal.aborted){if(isEvent)h.eventError=true;else{h.weatherError=true;h.weatherDue=Date.now()+60000;}}}
 finally{if(h[ctrlName]===c){h[ctrlName]=null;if(isEvent)h.attempted=true;hostTick801();}}
}
function hostTick801(){
 const h=hostEvent801,now=Date.now();if(!h)return;if(document.hidden){hostAbort801();return;}
 const available=h.proofAt>0&&h.proofAt<=now+30000&&now-h.proofAt<=90000&&now>=hostSeason801&&now<hostDisplayEnd901;h.panel.hidden=!available;
 if(!available){hostAbort801();return;}
 const before=now<hostStart801,terminal=['finished','canceled','stopped'].includes(h.event?.stage),sec=Math.max(0,Math.ceil((hostStart801-now)/1000)),clock=[Math.floor(sec/3600)%24,Math.floor(sec/60)%60,sec%60].map(v=>String(v).padStart(2,'0')).join(':');
 const broadcastAt=h.broadcastAt;
 if(broadcastAt&&h.proofAt>=broadcastAt&&!h.broadcastStop&&(h.proofStatus==='offline'||h.proofStatus==='live'&&Number.isFinite(h.proofStart)&&h.proofStart>broadcastAt)){h.broadcastStop=h.proofAt;h.broadcastStopReason=h.proofStatus==='offline'?'配信終了を確認した時点':'別配信枠を確認した時点';}
 if(broadcastAt&&now>=broadcastAt){
  const elapsedSec=Math.max(0,Math.floor(((h.broadcastStop||Math.min(now,hostEnd801))-broadcastAt)/1000)),elapsed=[Math.floor(elapsedSec/3600),Math.floor(elapsedSec%3600/60),elapsedSec%60].map(v=>String(v).padStart(2,'0')).join(':');
  rightText354(h.clock,'公式配信開始から '+elapsed+' 経過 ｜ '+(h.broadcastStop?h.broadcastStopReason+' '+editorialTime(h.broadcastStop)+' JST（実際の終了時刻は未確認）':h.proofStatus==='live'&&h.proofStart===broadcastAt?'同一公式LIVE確認済み':'現在のLIVE状態未確認')+'（実歩行時間ではありません）');
 }else rightText354(h.clock,terminal?hostStages801[h.event.stage]:before?'開始予定まで '+(sec>=86400?Math.floor(sec/86400)+'日 ':'')+clock:h.event?hostStages801[h.event.stage]:'開催予定期間内・公式進行確認中');
 rightText354(h.phase,before?'開催前・公式公表待ち':h.event?hostStages801[h.event.stage]+(h.event.area?' ｜ 企画全体の公表エリア：'+h.event.area:'')+(h.eventError?'（前回確認）':''):h.eventError?'公式進行を取得できません':'主催の公表待ち');
 rightText354(h.observed,(h.event?.stage==='broadcast'?'配信開始：':'公表：')+(h.event?editorialTime(h.event.at)+' JST':'未取得')+' ｜ 確認：'+(h.eventCheck?editorialTime(h.eventCheck)+' JST':'未取得')+(terminal?' ／ 取得終了':''));
 const distance845=h.distance845?(h.distance845.reference?'参考距離｜進捗 ':'公式公表距離｜進捗 ')+(h.distance845.coveredTenths/10).toFixed(1)+'／'+(h.distance845.planned?'約':'')+(h.distance845.totalTenths/10).toFixed(1)+' km（'+h.distance845.percent.toFixed(1)+ '%）'+(h.distance845.planned?'・独自予定距離基準':'')+(h.distance845.reference?' ／ 提供 ':' ／ 確認 ')+new Date(h.distance845.checkedAt+32400000).toISOString().slice(0,16).replace('T',' ').replaceAll('-','/')+' JST':'';const ref845=h.referenceReceivedAt?'独自速報｜'+(h.referenceKind839==='katsuki-retired-reference'?'かつき リタイア':h.referenceKind839==='pass-reference'?'南魚沼市方面で道の駅付近を通過':h.referenceKind839==='route-pass-reference'?'南魚沼市方面の途中地点を通過':h.referenceKind839==='wide-rest-reference'?'南魚沼市方面で企画休憩中':h.referenceKind839==='rest-reference'?'企画途中で休憩中':h.referenceKind839==='resume-reference'?'企画を再開':h.referenceKind839==='finish-reference'?'企画の終了報告':'塩沢方面の途中地点に到着')+' ／ 提供時刻 '+new Date(h.referenceReceivedAt+32400000).toISOString().slice(0,16).replace('T',' ').replaceAll('-','/')+' JST':'';const line845=[distance845,ref845].filter(Boolean).join(' ｜ ');h.reference.hidden=!line845;rightText354(h.reference,line845);
 const w=h.weather,obs=w?.observation,at=Date.parse(obs?.observedAt),f=w?.forecast,issued=Date.parse(f?.issuedAt),day=new Date(now+32400000).toISOString().slice(0,10),today=f?.today?.date===day?f.today:null;
 const goodObs=Number.isFinite(at)&&at<=now+300000&&now-at<=21600000,goodF=Number.isFinite(issued)&&issued<=now+300000&&now-issued<=129600000;
 const temp=goodObs&&Array.isArray(obs.rows)?Object.entries(hostStations801).map(([code,name])=>{const hits=obs.rows.filter(r=>r?.code===code),v=hits.length===1?hits[0].temp:null;return name+' '+(Number.isFinite(v)&&v>=-60&&v<=60?v+'℃':'未取得');}):[];
 rightText354(h.temps,before?'開催期間中に取得します':temp.length?'実測 '+temp.join(' ／ ')+' ｜ 観測 '+editorialTime(at)+' JST'+(obs.stale||h.weatherError||now-at>1800000?'（前回観測・最新未確認）':''):'AMeDAS実測：未取得');
 const forecast=goodF&&today&&['中越','新潟県（週間）'].includes(today.area)&&typeof today.weather==='string'&&today.weather.length<=160?today.area+' '+today.weather:null;
 rightText354(h.forecast,forecast?'今日の予報：'+forecast+' ｜ 発表 '+editorialTime(issued)+' JST'+(f.stale||h.weatherError||now-issued>64800000?'（前回予報・最新未確認）':''):'天気予報：未取得');
 rightText354(h.stamp,'気象確認：'+(Number.isSafeInteger(w?.checkedAt)?editorialTime(w.checkedAt)+' JST':'未取得')+(h.weatherError?' ／ 最新取得失敗':w?.status==='partial'?' ／ 一部未取得':'')+(terminal?' ／ 取得終了':''));
 if(!hostEventActive801(h,now)){hostAbort801();return;}
 void hostLoad801(h,'event');if(!h.eventCtrl)void hostLoad801(h,'weather');
}
async function creatorRefresh741(){
 const t=fixedCreator741,u=creatorUi741;if(!t||!u||document.hidden||creatorRequest741)return;const ctrl=new AbortController();creatorRequest741=ctrl;u.refresh.disabled=true;
 try{
 const res=await fetch('/api/watch-creator-live?'+new URLSearchParams({platform:t.p,id:t.id}),{cache:'no-store',signal:AbortSignal.any([ctrl.signal,AbortSignal.timeout(14000)])}),d=await res.json(),now=Date.now();
 if(ctrl.signal.aborted||document.hidden||creatorRequest741!==ctrl)return;
 if(!res.ok||d?.p!==t.p||d.id!==t.id||!Number.isSafeInteger(d.checkedAt)||d.checkedAt>now+30000||now-d.checkedAt>60000||!['live','offline','not-found'].includes(d.status)||!Array.isArray(d.rows)||d.rows.length>20||d.rows.some(r=>!creatorRow741(r,t))||(d.status==='live')!==!!d.rows.length)throw Error('source');
 if(t.p==='kick'){if(!/^[1-9]\d{0,14}$/.test(String(d.uid||''))||creatorUid741&&creatorUid741!==d.uid||d.rows.some(r=>String(r.kickOfficialId)!==d.uid))throw Error('identity');const firstIdentity=!creatorUid741;creatorUid741=d.uid;if(firstIdentity)creatorCommentHydrate760();creatorBanner759(u,d);creatorAboutRender761(u,d);hostAccept801(d);}
 if((sharedMode916==='auto'||sharedMode916==='direct')&&(t.p==='kick'&&d.source==='Kick公式公開チャンネル'||t.p==='nico'&&['ニコニコ公式公開番組履歴','ニコニコ公式 新着放送（取得範囲）'].includes(d.source)&&(d.status==='live'||d.status==='not-found'&&d.source==='ニコニコ公式公開番組履歴')))mountSharedChat770(siteWatch347?.chatColumn,{...t,directHome935:sharedMode916==='direct'},true);
 const name=safeText(d.name,160)||t.id;rightText354(u.name,name+' の専用視聴ページ');const fixedKey=t.p==='kick'?'kick|'+t.id:t.id[0]==='u'?'nico-user|'+t.id.slice(1):'nico-channel|'+t.id.slice(1);favoriteSet748(u.favorite,{key:fixedKey,kickId:t.p==='kick'?String(d.uid||''):''},name);const avatarUrl=t.p==='kick'?watchDirectoryAvatar604({id:t.id,kickOfficialId:d.uid,profilePicture:d.profilePicture||d.rows[0]?.profilePicture},'kick'):t.id[0]==='u'?'https://img.nicoprofile.nimg.jp/usericon/'+Math.floor(Number(t.id.slice(1))/10000)+'/'+t.id.slice(1)+'.jpg':'https://secure-dcdn.cdn.nimg.jp/comch/channel-icon/64x64/ch'+t.id.slice(1)+'.jpg';if(u.avatar.dataset.src!==String(avatarUrl||'')){u.avatar.dataset.src=String(avatarUrl||'');u.avatar.replaceChildren(el('span',t.p==='kick'?'K':'ニ'));if(avatarUrl){const img=el('img');img.alt='配信者アイコン';img.src=avatarUrl;img.referrerPolicy='no-referrer';img.onerror=()=>img.remove();u.avatar.append(img);}}document.title=name+'｜KANACHINTV 配信者専用ページ';
 frames[t.p]={status:'ok',home:false,stale:false,fetchedAt:new Date(d.checkedAt).toISOString(),entries:d.rows};
 const rows=d.rows,stamp=editorialTime(d.checkedAt),offline=t.p==='kick'&&d.status==='offline'&&d.source==='Kick公式公開チャンネル',publicNone=t.p==='nico'&&d.status==='not-found'&&d.partial===false&&d.source==='ニコニコ公式公開番組履歴';rightText354(u.status,(rows.length?'● 放送中 '+rows.length+'番組':d.status==='offline'?'現在オフライン':'公開番組履歴の取得範囲に放送中の番組なし')+' ｜ '+stamp+' 更新'+(d.partial?'（公開取得範囲のみ）':''));
 const signature=JSON.stringify(rows);if(u.list._sig!==signature){u.list._sig=signature;u.list.replaceChildren();for(const row of rows){const b=el('button','▶ '+(row.title||'放送中の番組'),'refresh');b.type='button';b.onclick=()=>creatorSelect741(row,t.p);u.list.append(b);}}
 const current=rows.find(r=>r.id+'|'+r.startedAt===creatorKey741);
 if(current&&siteWatchState347)siteWatchRefresh347(now);else if(!current&&siteWatchState347){siteWatchClose347();creatorKey741='';}
 if(rows.length===1&&!siteWatchState347&&creatorClosed741!==rows[0].id+'|'+rows[0].startedAt)creatorSelect741(rows[0],t.p);
 if(!rows.length){if(siteWatchState347)siteWatchClose347();creatorKey741='';creatorClosed741='';creatorStage754(u,offline||publicNone?'offline':'unknown',offline?'放送休止中':publicNone?'公開放送なし（公式確認）':'放送状況未確認');}else if(!siteWatchState347)creatorStage754(u,'live','放送中');
 }catch{if(creatorRequest741===ctrl&&!ctrl.signal.aborted){hostRevoke801();rightText354(u.status,'公開放送の状態は未確認です。30秒後に再確認します。');frames[t.p]=null;u.list.replaceChildren();u.list._sig='';creatorStage754(u,siteWatchState347?'live':'unknown','放送状況未確認');}}
 finally{if(creatorRequest741===ctrl){creatorRequest741=null;u.refresh.disabled=false;}}
}
function creatorInit741(t){
 platform=t.p;document.body.dataset.platform=t.p;const wrap=document.querySelector('.wrap'),box=el('section',null,'creator-fixed741'),heading=el('h1'),name=el('a','配信者専用ページ '+t.id),avatar=el('a',null,'watch-avatar355 creator-fixed-avatar748'),favorite=favoriteButton748(),status=el('p','公式の放送状況を確認中…'),list=el('div',null,'creator-live-list741'),tools=el('div',null,'creator-live-tools741'),refresh=el('button','放送状況を更新','refresh'),official=el('a','公式プロフィール ↗'),copy=el('button','固定URLをコピー','refresh');
 official.href=t.p==='kick'?'https://kick.com/'+t.id:t.id[0]==='u'?'https://www.nicovideo.jp/user/'+t.id.slice(1):'https://ch.nicovideo.jp/ch'+t.id.slice(1);official.target='_blank';official.rel='noopener noreferrer';name.href=t.p==='nico'&&t.id[0]==='u'?'https://live.nicovideo.jp/watch/user/'+t.id.slice(1):official.href;name.target='_blank';name.rel='noopener noreferrer';avatar.href=name.href;avatar.target='_blank';avatar.rel='noopener noreferrer';avatar.setAttribute('aria-label','配信者公式サイト');avatar.append(el('span',t.p==='kick'?'K':'ニ'));heading.append(name);refresh.type=copy.type='button';refresh.onclick=()=>void creatorRefresh741();copy.onclick=async()=>{try{await navigator.clipboard.writeText(location.origin+location.pathname);copy.textContent='コピーしました';}catch{copy.textContent='アドレスバーのURLをコピーしてください';}};
 const stage=el('div',null,'creator-stage754'),stagePattern=el('div',null,'creator-stage-pattern754'),stageLabel=el('strong','放送状況を確認中…','creator-stage-label754');stage.id='creatorStage754';stage.dataset.state='unknown';stage.setAttribute('role','img');stage.setAttribute('aria-label','放送状況を確認中');stagePattern.setAttribute('aria-hidden','true');stage.append(stagePattern,stageLabel);const auto=el('button','自動再生 ON','refresh');auto.type='button';auto.setAttribute('aria-pressed','true');auto.onclick=()=>{watchCreatorAutoPlayback743=!watchCreatorAutoPlayback743;auto.setAttribute('aria-pressed',String(watchCreatorAutoPlayback743));auto.textContent=watchCreatorAutoPlayback743?'自動再生 ON':'自動再生 OFF';if(watchCreatorAutoPlayback743&&siteWatchState347&&!siteWatchFrame347&&!siteWatch347?.start.disabled&&!document.hidden)siteWatchStart347();};tools.append(official,auto,favorite);if(t.p==='nico'&&t.id[0]==='u'){const fixed=el('a','ニコ生公式固定視聴 ↗');fixed.href='https://live.nicovideo.jp/watch/user/'+t.id.slice(1);fixed.target='_blank';fixed.rel='noopener noreferrer';tools.append(fixed);}tools.append(refresh,copy);const about=el('details',null,'creator-about761');about.open=true;const aboutOfficial=el('a','Kick公式 概要ページ ↗');aboutOfficial.href='https://kick.com/'+t.id+'/about';aboutOfficial.target='_blank';aboutOfficial.rel='noopener noreferrer';about.append(el('summary','配信者の概要・SNS'),el('p','公開プロフィールを確認中…','creator-about-bio761'),el('div',null,'creator-about-links761'),aboutOfficial,el('small','Kick公式プロフィール掲載情報','creator-about-stamp761'));const identity=el('div',null,'creator-fixed-head748');identity.append(avatar,heading);const banner=el('div',null,'creator-banner759');banner.hidden=true;banner.dataset.src='';if(t.p==='kick')box.append(banner);box.append(identity,status,tools,list,el('small','このアドレスは番組が変わっても同じです。1番組のみ確認できた場合は公式プレイヤーの自動再生を開始します。ブラウザーや公式の視聴条件により手動操作が必要な場合があります。'));if(t.p==='kick')box.append(about);hostPanel801(box,t);wrap.prepend(box);creatorUi741={box,name,avatar,banner,about:t.p==='kick'?about:null,favorite,status,list,refresh,stage,stageLabel};status.setAttribute('role','status');creatorStage754(creatorUi741,'unknown','放送状況を確認中…');if(sharedMode916==='manual')mountSharedChat770(siteWatch347?.chatColumn,t);
 document.getElementById('watchBack721').href='/KANACHINTV?platform='+t.p;document.getElementById('watchRank731').href=rankingPlatformPath541(t.p);rightText354(document.getElementById('watchSelection721'),'配信者固定ページ ｜ '+t.id);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){creatorRequest741?.abort();creatorRequest741=null;refresh.disabled=false;watchChatCancel603();hostAbort801();}else{void creatorRefresh741();hostTick801();if(siteWatchActive357&&siteWatchState347)watchChatDue353=0;}});
 window.addEventListener('pagehide',()=>{watchHistory743?.ctrl?.abort();clearInterval(creatorTimer741);clearInterval(watchClockTimer739);creatorRequest741?.abort();creatorRequest741=null;hostAbort801();siteWatchCloseFrame347();});
 window.addEventListener('pageshow',e=>{if(e.persisted){creatorTimer741=setInterval(creatorRefresh741,30000);watchClockTimer739=setInterval(()=>{if(!document.hidden){watchStandaloneClock739();watchHistoryTick746();watchViewerStats748();hostTick801();}},1000);void creatorRefresh741();}});
 watchHistoryOpen743(t.p,t.id);void creatorRefresh741();creatorTimer741=setInterval(creatorRefresh741,30000);watchClockTimer739=setInterval(()=>{if(!document.hidden){watchStandaloneClock739();watchHistoryTick746();watchViewerStats748();hostTick801();}},1000);
}

function watchStandaloneInit721(){
 if(fixedCreator741){creatorInit741(fixedCreator741);return;}
 const target=watchStandaloneTarget721(location.search);platform=target.p;document.body.dataset.platform=platform;document.getElementById('watchBack721').href='/KANACHINTV?platform='+platform;document.getElementById('watchRank731').href=rankingPlatformPath541(platform);
 const v=siteWatchPanel347();if(!v)return;v.address.closest('form').addEventListener('submit',e=>{const fixed=nicoFixedAddress743(v.address.value);if(fixed){e.preventDefault();e.stopImmediatePropagation();location.assign(fixed);}},{capture:true});
 if(target.invalid){document.getElementById('watchSelection721').textContent='選局URLが無効です。放送中の番組または公式URLから選び直してください。';siteWatchDirectoryOpen422(platform);}
 else if(target.id){siteWatchOpen347({id:target.id,name:target.id,title:'選局した配信 '+target.id},platform,true);const selected=siteWatchState347;if(selected&&target.p==='kick')selected.directAuto774=true;else if(selected&&target.p==='nico'&&!document.hidden)siteWatchStart347();void watchStandaloneFrames721(platform).then(()=>{if(target.p!=='kick'||document.hidden||siteWatchState347!==selected||!siteWatchActive357||siteWatchFrame347)return;const f=frames.kick,r=(f?.entries||[]).find(x=>x.id===target.id&&!x.held&&!x.stale&&x.live!==false);if(!r||!validFrame(f,Date.now())||staleFrame(f,Date.now())){v.status.textContent='放送中の確認待ち。公式プレイヤーを手動で開くか、公式サイトをご利用ください。';return;}selected.title=safeText(r.title,180)||target.id;selected.name=safeText(r.name,100)||target.id;selected.rankReady774=true;watchProgramTryAuto774(selected);});}
 else{siteWatchDirectoryOpen422(platform);void watchStandaloneFrames721(platform);}
 document.addEventListener('visibilitychange',()=>{if(document.hidden){watchStandalonePause721();watchChatCancel603();watchProgramCancel774();if(siteWatchActive357&&watchChat353)watchChat353.status.textContent='配信元コメント：タブ非表示のため取得一時停止';}else{if(watchProgramSuspended774){void watchProgramPoll774(true);return;}if(siteWatchState347){void watchStandaloneFrames721(siteWatchState347.p);if(siteWatchActive357&&watchChat353?.mode.value!=='own'){watchChatDue353=0;void watchChatTick353(Date.now());}}if(v.directory.open)void siteWatchDirectoryLoad422();}});
 window.addEventListener('pagehide',()=>{watchHistory743?.ctrl?.abort();clearInterval(watchClockTimer739);clearInterval(watchStandaloneTimer721);watchStandalonePause721();watchProgramCancel774();siteWatchCloseFrame347();});
 window.addEventListener('pageshow',e=>{if(!e.persisted)return;watchClockTimer739=setInterval(()=>{if(!document.hidden){watchStandaloneClock739();watchHistoryTick746();watchViewerStats748();}},1000);watchStandaloneTimer721=setInterval(watchStandaloneTick721,30000);if(watchProgramSuspended774){void watchProgramPoll774(true);return;}if(siteWatchState347){v.start.disabled=false;v.status.textContent='戻りました。公式プレイヤーを開いて再開できます。';void watchStandaloneFrames721(siteWatchState347.p);}else siteWatchDirectoryOpen422(platform);});
 watchClockTimer739=setInterval(()=>{if(!document.hidden){watchStandaloneClock739();watchHistoryTick746();watchViewerStats748();}},1000);watchStandaloneClock739();watchStandaloneTimer721=setInterval(watchStandaloneTick721,30000);
}
function watchStandaloneTick721(){if(document.hidden)return;if(watchProgramSuspended774){void watchProgramPoll774();return;}void watchProgramPoll774();if(siteWatchState347)void watchStandaloneFrames721(siteWatchState347.p);if(siteWatch347?.directory.open&&watchDir422.p==='kick')void watchStandaloneFrames721('kick');}
`;
export function watchStandaloneHtml721(rankingHtml,sharedMode="off"){
 const mode=["manual","auto","direct","off"].includes(sharedMode)?sharedMode:"off";
 rankingHtml=rankingHtml.replace(/\r\n/g,"\n");
 const css=sharedPart(rankingHtml,'CSS'),shared=sharedPart(rankingHtml,'JS'),stateHook="if(typeof standaloneWatch721!=='undefined'&&standaloneWatch721&&res.ok)watchViewerAccept748(d,serverNow,false);";
 if(shared.split(stateHook).length!==2)throw Error('missing selected live state hook');
 const player=shared.replace(stateHook,"if(typeof standaloneWatch721!=='undefined'&&standaloneWatch721&&res.ok){if(watchProgramStateAccept774(d,serverNow))return;watchViewerAccept748(d,serverNow,false);}");
 const obsStart=rankingHtml.indexOf('function kickObservation286('),obsEnd=rankingHtml.indexOf('function detailMetricData(',obsStart);
 if(obsStart<0||obsEnd<=obsStart||obsEnd-obsStart>4000)throw Error('shared metric helper unavailable');
 const metrics=rankingHtml.slice(obsStart,obsEnd);
 if(/<\/script\s*>/i.test(metrics))throw Error('unsafe metric helper');
 return '<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KANACHINTV｜LIVE視聴専用ページ</title><style>'+String.raw`
 :root{--accent:#006fce;--pale:#edf6ff;--line:#dedede;--ink:#252525}*{box-sizing:border-box}body{margin:0;background:#eef3f8;color:var(--ink);font:15px/1.5 system-ui,"Meiryo",sans-serif}body[data-platform=nico]{--accent:#006fce;--pale:#edf6ff;background:#f5f5f5}body[data-platform=kick]{--accent:#22753e;--pale:#e6f5e9;--line:#dce4ee;--ink:#1b2b40}header{background:white;border-bottom:3px solid var(--accent);padding:10px 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}header b{font-size:18px;color:var(--accent)}a{color:var(--accent);overflow-wrap:anywhere}button,input,select{font:inherit}button{cursor:pointer}[hidden]{display:none!important}.wrap{width:min(100%,1440px);margin:auto;padding:16px}.wrap>main{padding:10px;color:#50677d;font-size:13px}.refresh{border:1px solid var(--line);border-radius:5px;background:white;color:var(--accent);padding:6px 9px}.muted{color:#526477}#watchSelection721{font-size:13px;color:#435b6e;margin:3px 0}.site-watch347{overflow-wrap:anywhere}.site-watch347 [hidden]{display:none!important}@media(max-width:550px){.wrap{padding:8px}header{padding:8px 10px}}
 `+css+String.raw`
 .creator-fixed741{background:white;border:1px solid var(--line);border-top:4px solid var(--accent);padding:14px;border-radius:8px;margin:0 0 12px}.creator-fixed741 h1{font-size:22px;margin:0 0 5px;color:var(--accent)}.creator-fixed741 p{margin:4px 0 8px}.creator-live-tools741,.creator-live-list741{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}.creator-live-list741 button{max-width:100%;overflow-wrap:anywhere;text-align:left}.creator-fixed741 small{color:#526477}.creator-fixed741~.site-watch347{margin-top:0}.creator-stage754{position:relative;display:grid;place-items:center;width:100%;height:100%;aspect-ratio:16/9;margin:0;overflow:hidden;border:0;border-radius:5px;background:#17222d;color:white}.creator-stage754[hidden]{display:none!important}.creator-stage-pattern754{position:absolute;inset:0;background:linear-gradient(150deg,#26323f,#101820)}.creator-stage754[data-state=offline] .creator-stage-pattern754{background:linear-gradient(to right,#c4c4c4 0 14.285%,#d4c742 14.285% 28.57%,#40cbd2 28.57% 42.855%,#43c66c 42.855% 57.14%,#bb4ab0 57.14% 71.425%,#db4e4b 71.425% 85.71%,#375fbd 85.71% 100%)}.creator-stage754[data-state=offline] .creator-stage-pattern754::after{content:'';position:absolute;inset:75% 0 0;background:linear-gradient(to right,#101010 0 20%,#373737 20% 40%,#777 40% 60%,#b8b8b8 60% 80%,#eee 80% 100%)}.creator-stage-label754{position:relative;text-align:center;font-size:clamp(12px,2.6vw,24px);padding:8px 16px;max-width:90%;overflow-wrap:anywhere;background:#131b24e8;color:white;border:1px solid #f8f8f87d;border-radius:4px;letter-spacing:.07em}
 .watch-history743{background:white;border:1px solid var(--line);border-radius:8px;padding:13px;margin:12px 0}.watch-history743 h2{font-size:19px;color:var(--accent);margin:0 0 4px}.watch-history743 p{font-size:12px;margin:4px 0}.watch-history-tools743{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}.watch-history-tools743 select{background:white;border:1px solid var(--line);padding:5px;border-radius:4px;max-width:100%;min-width:0}.watch-history-list743{display:grid;gap:6px;margin:8px 0}.watch-history-row743{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px;border:1px solid var(--line);border-radius:6px;min-width:0}.watch-history-row743>div{min-width:0;overflow-wrap:anywhere}.watch-history-row743 small{color:#526477}.watch-history-row743 a{flex:none;text-align:center;text-decoration:none;max-width:150px}@media(max-width:500px){.watch-history-row743{align-items:flex-start;flex-direction:column}.watch-history-row743 a{max-width:100%}}
 .watch-history-thumb746{position:relative;width:144px;flex:none;aspect-ratio:16/9;background:#dbe5ee;display:grid;place-items:center;overflow:hidden;border-radius:5px;color:#526477;font-size:11px}.watch-history-thumb746 img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.watch-history-thumb-link746{position:relative;flex:none;text-decoration:none}.watch-history-play746{position:absolute;right:6px;bottom:5px;background:#111d;color:white;padding:3px 7px;border-radius:5px}.watch-history-row743{justify-content:flex-start}.watch-history-row743>div:not(.watch-history-thumb746){flex:1}.watch-history-row743>a.refresh{margin-left:auto}@media(max-width:500px){.watch-history-row743{display:grid;grid-template-columns:112px minmax(0,1fr);align-items:start}.watch-history-thumb746{width:112px}.watch-history-row743>a.refresh{grid-column:1/-1;margin-left:0;max-width:none}.watch-history-row743>div:not(.watch-history-thumb746){width:100%}}
 .watch-favorite748{margin-left:auto;border:1px solid #d5c18c;background:#fff;color:#6b4a00;border-radius:6px;font-size:12px;font-weight:750;padding:7px 9px;white-space:nowrap;cursor:pointer}.watch-favorite748[aria-pressed=true]{background:#fff2ba;color:#674300;border-color:#e1b82f}.creator-about761{margin:11px 0 3px;padding:10px 12px;border:1px solid var(--line);border-radius:7px;background:#f5faf6;color:#253b2e;min-width:0}.creator-about761 summary{font-weight:800;color:#205a35;cursor:pointer;font-size:15px}.creator-about761 .creator-about-bio761{white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px;margin:9px 0}.creator-about-links761{display:flex;gap:6px;flex-wrap:wrap;min-width:0;margin:6px 0}.creator-about-link761{font-weight:700;text-decoration:none;background:white;border:1px solid #bedbc5;border-radius:5px;padding:5px 8px;overflow-wrap:anywhere;min-width:0}.creator-about761 small{display:block;margin-top:6px}.creator-about761 > a{font-size:12px;font-weight:700}.watch-program-unavailable774{background:white;border:1px solid var(--line);border-top:4px solid var(--accent);border-radius:8px;padding:18px;margin:0 0 12px}.watch-program-unavailable774 h1{font-size:22px;margin:0 0 8px;color:var(--accent)}.watch-program-actions774{display:flex;gap:10px;flex-wrap:wrap;align-items:center}.watch-program-actions774 a{border:1px solid var(--line);border-radius:5px;padding:7px 10px;text-decoration:none;background:var(--pale)}.creator-banner759{width:100%;aspect-ratio:6/1;max-height:270px;overflow:hidden;border-radius:6px;margin:0 0 12px;background:#172323;display:grid;place-items:center}.creator-banner759 img{width:100%;height:100%;object-fit:contain;display:block}.creator-fixed-head748{display:flex;align-items:center;gap:10px}.creator-fixed-head748 h1{margin:0!important}.creator-fixed-avatar748{position:relative}.creator-fixed-avatar748 img{position:absolute;inset:0}.watch-identity355 .watch-avatar355[href],.watch-identity355 .site-watch-owner347[href]{cursor:pointer}.watch-identity355 .site-watch-owner347[href]:hover{text-decoration:underline}@media(max-width:500px){.watch-identity355{flex-wrap:wrap}.watch-favorite748{margin-left:0}}
 .creator-event801{background:#f0f8f3;border:1px solid #9dc9ac;border-left:4px solid #27864a;border-radius:8px;padding:12px;margin:12px 0 0;min-width:0;overflow-wrap:anywhere}.creator-event801 h2{font-size:clamp(17px,3vw,22px);margin:0;color:#175335}.creator-event801 h3{margin:0;font-size:14px;color:#175335}.creator-event-clock801{display:block;font-size:clamp(19px,4vw,30px);font-variant-numeric:tabular-nums;color:#185d38}.creator-event-grid801{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0}.creator-event-grid801 article{min-width:0;padding:8px;border:1px solid #d3e7d8;background:white;border-radius:6px}.creator-event-grid801 p{font-size:13px;margin:4px 0}.creator-event-links801{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.creator-event-links801 a{border:1px solid #8fbda0;border-radius:5px;padding:5px 8px;background:white;text-decoration:none;font-weight:700;font-size:13px}@media(max-width:650px){.creator-event-grid801{grid-template-columns:1fr}}
 /* Video-first layout and programme-time bar (not a seek position). */
 .watch-layout355{grid-template-columns:minmax(0,2.55fr) minmax(290px,1fr);gap:10px}.watch-left355{gap:0}.watch-left355>.watch-program355,.watch-left355>.watch-availability355,.watch-left355>.watch-operations355{margin-bottom:8px}.site-watch-stage347{border-radius:4px 4px 0 0}.site-watch-stage347:has(#nicoNativeFrame935){aspect-ratio:auto;min-height:650px;height:clamp(650px,88vh,900px)}.site-watch-stage347:has(#nicoNativeFrame935) .watch-chat-flow353{bottom:auto;height:clamp(75px,32vh,360px)}@media(max-width:550px){.site-watch-stage347:has(#nicoNativeFrame935){height:680px;min-height:680px}}.watch-player-bar739{background:#101114;color:#fff;padding:5px 9px 7px;border-radius:0 0 4px 4px;margin-bottom:9px;min-width:0}.watch-player-track739{height:4px;background:#43464c;margin:0 0 5px;border-radius:3px;overflow:hidden}.watch-player-track739>div{height:100%;width:0;background:var(--accent)}.watch-player-line739{display:flex;align-items:center;gap:9px;flex-wrap:wrap;font-size:12px;font-variant-numeric:tabular-nums}.watch-player-line739 strong{font-size:13px;white-space:nowrap}.watch-player-line739 b{color:#aab0b8;white-space:nowrap}.watch-player-line739 b[data-live739=true]{color:#ff4168}.watch-player-controls739{display:flex;gap:5px;flex-wrap:wrap;margin-left:auto}.watch-player-bar739 button{border:1px solid #555;background:#27292f;color:#fff;padding:3px 7px;border-radius:3px;font:12px system-ui,sans-serif}.watch-player-bar739 button:disabled{opacity:.5;cursor:default}.watch-player-bar739 small{display:block;color:#aeb4bf;font-size:10px;margin-top:3px}.watch-chat353{background:#fff}.watch-chat-list353 li{border-bottom:1px dashed #d5d5d5}.watch-chat-list353 li>span{font-size:13px}.watch-chat-title353{color:#252525}.watch-chat-form353 .site-watch-primary347{background:var(--accent);color:white}.watch-chat-tabs355 button[aria-pressed=true]{color:#fff;background:var(--accent);border-color:var(--accent)}
 @media(max-width:900px){.watch-layout355{grid-template-columns:minmax(0,1fr)}}@media(max-width:550px){.watch-player-line739{gap:6px}.watch-player-controls739{margin-left:0}.watch-player-bar739 button{padding:4px 6px}}
 /* KANACHINTV: large white gothic characters, thin dark edge and small shadow. */
 .watch-realtime-stamp786{font-size:11px;line-height:1.5;color:#43576b;margin:4px 0 8px;overflow-wrap:anywhere}.watch-chat-moving353,.watch-chat-moving353[data-kind353=own]{font-family:"Meiryo","Yu Gothic UI","Hiragino Kaku Gothic ProN","Noto Sans CJK JP",sans-serif;font-weight:800;letter-spacing:0;color:#fff;-webkit-text-stroke:.035em #171717;paint-order:stroke fill;text-shadow:1px 1.5px 2px #000,0 0 1px #000;line-height:1.1}
 `+(mode==='off'?'':SHARED_CHAT_STYLE770)+'</style></head><body><header><div><b>▶ KANACHINTV</b><p id="watchSelection721" role="status">配信を選択してください</p></div><nav style="display:flex;gap:12px;flex-wrap:wrap"><a id="watchBack721" href="/KANACHINTV">← KANACHINTVトップ</a><a id="watchCreatorLink741" href="#" hidden>配信者専用ページ</a><a id="watchRank731" href="/rankings/next/niconico">ランキング</a><button id="nicoInline935" class="refresh" type="button" hidden>独自プレーヤー（許可済みURL）</button><a id="nicoNative934" href="/KANACHINTV/nico-player" target="_blank" rel="noopener noreferrer" hidden>別窓で開く ↗</a></nav></header><div class="wrap"><main>公式視聴、または配信者・権利者が許可した直接映像URLで視聴できます。映像の中継・保存は行いません。外部視聴・ログイン制限は公式サイトをご確認ください。配信元コメントは選局した1番組の公開取得分のみです。'+(sharedMode==='paused'?'<p role="status">共有コメントは通信量保護のため一時停止中です。従来の独自コメントはそのまま非公開で使えます。</p>':'')+'</main></div>'+((mode==='auto'||mode==='direct')?'<script src="/assets/tv-shared-chat-916.js"></script>':'')+'<script>'+watchCreatorTarget741.toString()+'\n'+watchCreatorHref741.toString()+'\n'+nicoFixedAddress743.toString()+'\n'+[watchFavoriteKeys744,watchFavoriteNumeric744,watchFavoriteIdentity744,watchFavoriteMeta744,watchFavoriteHref744].map(f=>f.toString()).join('\n')+'\n'+watchStandaloneTarget721.toString()+'\n'+watchKickOfficialFallback733.toString()+'\n'+'const sharedMode916='+JSON.stringify(mode)+';\n'+(mode==='manual'?SHARED_CHAT_CLIENT770:mode==='off'?'function mountSharedChat770(){}':'')+'\n'+adapter+'\n'+metrics+'\n'+player+'\nwatchStandaloneInit721();</script></body></html>';
}
