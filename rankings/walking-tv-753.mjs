// Temporary KANACHINTV event viewer. Share the special-page roster and verified
// multi-player implementation rather than maintaining a second live identity set.
export function walkingTvHtml753(source){
 const section=id=>{const begin=source.indexOf('<section id="'+id+'"'),end=source.indexOf('</section>',begin);if(begin<0||end<0)throw Error('walking section '+id);return source.slice(begin,end+10);};
 const style=source.match(/<style>([\s\S]*?)<\/style>/)?.[1],from=source.indexOf("<script>(()=>{'use strict';"),to=source.indexOf('function draw(){',from);
 if(!style||from<0||to<0)throw Error('walking shared player boundary');
 const replace=(s,a,b)=>{if(s.split(a).length!==2)throw Error('walking shared marker');return s.replace(a,b);};
 // Inert roster provenance is kept in the DOM for the existing exact ID checks.
 // No profile or player request is made from this page before the event window.
 const roster=section('plannedParticipants711').replace('<section id=','<section hidden id=').replace(/<img src=/g,'<img data-src=');
 // Visible link-only entries are separate from the inert multiview roster. No image requests before the event.
 const linkOnly=[...roster.matchAll(/<article class="planned-card711" data-profile="link-only">[\s\S]*?<\/article>/g)].map(m=>m[0].replace(/<img\b[^>]*>/g,'')).join('');
 const referenceLinks=linkOnly?'<section id="walkingLinkOnly763"><h2>公式配信リンクのみ</h2><p class="muted">利用者提供の参考参加予定。マルチ視聴・コメント取得の対象外です。</p><div class="planned-grid711">'+linkOnly+'</div></section>':'';
 let shared=source.slice(from,to);
 shared=replace(shared,"c.querySelector('img')?.getAttribute('src')","c.querySelector('img')?.getAttribute('data-src')");
 shared=replace(shared,"if(p.icon){const img=node('img');img.src=p.icon;img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';img.onerror=()=>img.remove();who.append(img);}",""); 
 shared=replace(shared,"const event=data?.latest;$('walkMultiProgress719').textContent=event?'公式進行：'+event.label+(event.area?'（公表エリア '+event.area+'）':'')+' ｜ '+event.summary+' ｜ 公表 '+fmt(event.reportedAt)+' JST':'進行：公式発表待ち（現在地の推測なし）';","const event=data?.latest;$('walkMultiProgress719').textContent=event&&['finished','canceled','stopped'].includes(event.stage)?'主催発表：終了・中止等。詳細は特設ページへ。':now<start?'開催前・予定 12月31日12時 JST':now>=end?'予定期間終了・結果は特設ページへ':'予定期間中｜現在の配信確認のみ。参加確定ではありません。';");
 // KANACHINTV's own tile chrome only; the official iframe lifecycle and identity
 // checks remain the special page's implementation. No provider media controls
 // are simulated and no cross-origin document or stream is accessed.
 shared=replace(shared,"who.append(node('strong',p.name));box.append(who,status,stage,actions);","const liveBadge=node('span','開催前','tv-live-badge765'),clock=node('small','開始から —','tv-player-clock765');liveBadge.dataset.tvLive765='false';who.append(node('strong',p.name),liveBadge,clock);box.dataset.tvChrome765='true';box.append(who,status,stage,actions);");
 shared=replace(shared," multiCards719.set(p,{box,status,stage,toggle,sound,chat,key:null});",String.raw`
 let fit=null,full=null,notice=null;if(p.slug){fit=button719('拡大表示',()=>{if(!multiOpen719.has(p.slug)||!verifiedLive719().has(p.slug))return;const expanded=box.dataset.tvFit765==='wide';box.dataset.tvFit765=expanded?'normal':'wide';fit.setAttribute('aria-pressed',String(!expanded));fit.textContent=expanded?'拡大表示':'等幅表示';});fit.classList.add('tv-fit765');fit.setAttribute('aria-label',p.name+'のタイル表示サイズ');fit.setAttribute('aria-pressed','false');full=button719('全画面',async()=>{if(!multiOpen719.has(p.slug)||!verifiedLive719().has(p.slug))return;try{if(document.fullscreenElement===box)await document.exitFullscreen();else if(document.fullscreenEnabled&&typeof box.requestFullscreen==='function')await box.requestFullscreen();else notice.textContent='このブラウザーでは全画面表示に対応していません。';}catch{notice.textContent='全画面表示を開始できませんでした。公式プレイヤー側でも操作できます。';}});full.classList.add('tv-full765');full.setAttribute('aria-label',p.name+'のタイル全画面');notice=node('small','','tv-full-note765');notice.setAttribute('role','status');actions.append(fit,full,notice);}
 multiCards719.set(p,{box,status,stage,toggle,sound,chat,liveBadge,clock,fit,full,notice,key:null});
`);
 shared=replace(shared,"  if(c.toggle){c.toggle.disabled=!r;c.toggle.textContent=open?'閉じる':'開く';",String.raw`
  const since=r&&rowStart719(r),elapsed=Number.isFinite(since)&&since<=now?Math.floor((now-since)/1000):null;const label=!p.slug?'ID未照合':r?'● LIVE 確認':now<start?'開催前':inEvent?'LIVE未確認':'期間終了';if(c.liveBadge.textContent!==label)c.liveBadge.textContent=label;c.liveBadge.dataset.tvLive765=String(!!r);const elapsedText=elapsed===null?'開始から —':'開始から '+String(Math.floor(elapsed/3600)).padStart(2,'0')+':'+String(Math.floor(elapsed/60)%60).padStart(2,'0')+':'+String(elapsed%60).padStart(2,'0');if(c.clock.textContent!==elapsedText)c.clock.textContent=elapsedText;
  if(c.fit){c.fit.disabled=!open;if(!open){c.box.dataset.tvFit765='normal';c.fit.setAttribute('aria-pressed','false');c.fit.textContent='拡大表示';}c.full.disabled=!open||!document.fullscreenEnabled||typeof c.box.requestFullscreen!=='function';c.full.textContent=document.fullscreenElement===c.box?'全画面解除':document.fullscreenEnabled?'全画面':'全画面非対応';if(!open&&document.fullscreenElement===c.box&&typeof document.exitFullscreen==='function')document.exitFullscreen().catch(()=>{});}
  if(c.toggle){c.toggle.disabled=!r;c.toggle.textContent=open?'■ 停止':'▶ 開く';`);
 let multi=section('walkMulti719');
 multi=replace(multi,'<h2>📺 参加予定者のマルチLIVE視聴</h2>','<h2>📺 KANACHINTV専用マルチプレーヤー</h2><button class="btn" id="refresh" type="button" disabled>更新</button>');
 multi=replace(multi,'<span id="walkVideoCount724"></span>','<span id="walkVideoCount724"></span><a class="btn" href="/KANACHINTV">KANACHINTVへ</a>');
 multi=replace(multi,'公式プレイヤーを直接表示（初期ミュート）。','カスタム操作パネルはKANACHINTV専用。映像・音声はKick公式プレイヤーを直接表示（初期ミュート）。開始からの経過は公式開始時刻から計算し、再生位置ではありません。');
 const header='<header><div class="eyebrow">KANACHINTV ｜ 期間限定の特設視聴</div><h1>地獄の極寒ニートウォーキング</h1><p id="tvPhase753" role="status">開催予定 12月31日12:00 JST〜1月1日23:59 JST</p><div class="links"><a class="btn" href="/KANACHINTV">← KANACHINTV</a><a class="btn" href="/rankings/kick-walking-2026">企画特設・結果を見る →</a></div><p>視聴は確認済みのKick公式プレイヤーを直接表示します。第三者投稿の参考23名＋主催者、利用者提供1名。マルチ視聴対象のアカウント照合22件。公式リンクのみの配信者は対象外です。実際の企画参加、現在地は判断しません。映像・音声の再配信、録画、保存を行いません。</p><p id="updated" role="status"></p></header>';
 const info='<section id="eventLive756" aria-label="企画リアルタイム情報"><div class="bar"><h2>企画リアルタイム情報</h2><a href="/rankings/kick-walking-2026">公式告知・結果・地図の特設へ →</a></div><div class="event-info-grid756"><article><h3>主催の公表・開催進行</h3><p id="eventPhase756" role="status">開催前・公式進行発表待ち</p><p class="muted" id="eventCheck756">確認時刻：未取得</p><p class="muted">登録済みの主催公表を約30秒ごとに確認。現在地・個人の行動は推測しません。</p></article><article><h3>気象庁｜予定地域の気象</h3><p id="weatherTemps756" role="status">開催期間中に取得します</p><p id="weatherForecast756" class="muted">天気予報：未取得</p><p id="weatherCheck756" class="muted">確認時刻：未取得</p><p class="muted">約5分ごとに固定観測所の実測と予報を確認。参加者の現在地ではありません。</p></article></div></section>';
 const ownChat='<section id="tvOwnChat756" aria-label="KANACHINTV専用コメント"><h2>💬 KANACHINTV専用コメント</h2><p class="muted">このタブ内だけの独自コメントです。ほかの視聴者やKickには送信されません。再読み込みで消えます。配信元のコメント欄とは別です。</p><ol id="tvOwnChatRows756" aria-label="独自コメント一覧"></ol><form id="tvOwnChatForm756"><label>名前（任意） <input id="tvOwnName756" maxlength="32" placeholder="名無し" disabled></label><label>コメント <input id="tvOwnBody756" maxlength="80" required placeholder="80文字まで" disabled></label><button id="tvOwnSend756" class="btn primary" type="submit" disabled>投稿</button><button id="tvOwnClear756" class="btn" type="button">このタブの履歴を消去</button></form><p id="tvOwnStatus756" class="muted" role="status">開催期間中に利用できます。</p></section>';
 const runtime=String.raw`
 let tvController753=null,tvTimer753=null,tvDue753=0,tvSeq753=0;
 let eventChecked756=0,eventError756=false,eventLatest756=null,weatherDue756=0,weatherController756=null,weatherDoc756=null,weatherError756=false;
 let ownRows756=[],ownLast756=0;
 const cleanOwn756=(v,max)=>String(v||'').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,max);
 function ownAllowed756(){return inWindow(Date.now())&&!document.hidden&&!videoOnly724;}
 function ownControls756(){const allowed=ownAllowed756();for(const id of ['tvOwnName756','tvOwnBody756','tvOwnSend756'])$(id).disabled=!allowed;if(!allowed)infoText756('tvOwnStatus756','開催期間・通常視聴モードで利用できます。');else if($('tvOwnStatus756').textContent==='開催期間・通常視聴モードで利用できます。')infoText756('tvOwnStatus756','このタブ内だけに表示します。');}
 function ownDraw756(){const l=$('tvOwnChatRows756');l.replaceChildren(...ownRows756.map(row=>{const li=node('li');li.append(node('small',fmt(row.at)+' JST ｜ '+row.name),node('p',row.body));return li;}));l.scrollTop=l.scrollHeight;}
 $('tvOwnChatForm756').onsubmit=e=>{e.preventDefault();if(!ownAllowed756())return;const now=Date.now(),body=cleanOwn756($('tvOwnBody756').value,80),name=cleanOwn756($('tvOwnName756').value,32)||'名無し';if(!body){infoText756('tvOwnStatus756','コメントを入力してください。');return;}if(ownLast756&&now-ownLast756<1200){infoText756('tvOwnStatus756','少し間隔を空けて投稿してください。');return;}ownLast756=now;ownRows756.push({at:now,name,body});ownRows756=ownRows756.slice(-80);ownDraw756();$('tvOwnBody756').value='';infoText756('tvOwnStatus756','このタブに表示しました。共有・Kickへの送信はしていません。');};
 $('tvOwnClear756').onclick=()=>{ownRows756=[];ownDraw756();infoText756('tvOwnStatus756','このタブの独自コメント履歴を消去しました。');};
 const stageNames756={started:'開始確認',walking:'移動中の公表',rest:'休憩の公表',arrived:'到着の公表',finished:'終了確認',canceled:'中止の公表',stopped:'中断の公表'};
 const stationNames756={'54841':'湯沢','54676':'十日町（近隣参考）','54616':'小出','54501':'長岡'};
 function infoText756(id,v){const n=$(id);if(n.textContent!==v)n.textContent=v;}
 function validStage756(v,now){const at=v?.reportedAt,confirmed=v?.confirmedAt;return Object.hasOwn(stageNames756,v?.stage||'')&&Number.isSafeInteger(at)&&Number.isSafeInteger(confirmed)&&at>=Date.parse('2026-12-17T00:00:00+09:00')&&at<=now+30000&&confirmed>=at&&confirmed<=now+30000?{stage:v.stage,at,confirmed}:null;}
 function tvInfo756(){
  ownControls756();const now=Date.now(),before=now<start,ended=now>=end||['finished','canceled','stopped'].includes(data?.latest?.stage),at=eventLatest756?.at;
  infoText756('eventPhase756',before?'開催前｜12月31日12:00 JST 開始予定':at?stageNames756[eventLatest756.stage]+' ｜ 公表 '+fmt(at)+' JST'+(eventError756?'（前回確認）':''):ended?'予定期間終了・公式結果未確認':eventError756?'主催の公表情報を取得できません':'予定期間中・主催の公表待ち');
  infoText756('eventCheck756','確認時刻：'+(eventChecked756?fmt(eventChecked756)+' JST':'未取得')+(eventError756?' ／ 最新取得失敗':'')+(ended?' ／ 取得終了':'')+(eventLatest756?' ／ 登録確認 '+fmt(eventLatest756.confirmed)+' JST':''));
  const w=weatherDoc756,obs=w?.observation,observed=Date.parse(obs?.observedAt),f=w?.forecast,issued=Date.parse(f?.issuedAt),day=new Date(now+9*3600000).toISOString().slice(0,10),today=f?.today?.date===day?f.today:null;
  const validObs=Number.isFinite(observed)&&observed<=now+300000&&now-observed<=21600000,validF=Number.isFinite(issued)&&issued<=now+300000&&now-issued<=129600000;
  const temps=validObs&&Array.isArray(obs.rows)?Object.entries(stationNames756).map(([code,name])=>{const hits=obs.rows.filter(r=>r?.code===code),v=hits.length===1?hits[0].temp:null;return name+' '+(Number.isFinite(v)&&v>=-60&&v<=60?v+'℃':'未取得');}):[];
  infoText756('weatherTemps756',before?'開催期間中に取得します':temps.length?'実測 '+temps.join(' ／ ')+' ｜ 観測 '+fmt(observed)+' JST'+(obs.stale||now-observed>1800000||weatherError756?'（前回観測・最新未確認）':''):'AMeDAS実測：未取得');
  const weather=validF&&today&&['中越','新潟県（週間）'].includes(today.area)&&typeof today.weather==='string'&&today.weather.length<=160?today.area+' '+today.weather:null;
  infoText756('weatherForecast756',weather?'今日の予報：'+weather+' ｜ 発表 '+fmt(issued)+' JST'+(f.stale||now-issued>64800000||weatherError756?'（前回予報・最新未確認）':''):'天気予報：未取得');
  infoText756('weatherCheck756','確認時刻：'+(Number.isSafeInteger(w?.checkedAt)?fmt(w.checkedAt)+' JST':'未取得')+(weatherError756?' ／ 最新取得失敗':w?.status==='partial'?' ／ 一部未取得':'')+(ended?' ／ 取得終了':''));
 }
 async function tvWeatherLoad756(){
  const now=Date.now();if(!inWindow(now)||document.hidden||weatherController756||now<weatherDue756)return;
  weatherDue756=now+300000;const c=new AbortController();weatherController756=c;
  try{
   const r=await fetch('/api/kick-walking-weather',{cache:'no-store',signal:AbortSignal.any([c.signal,AbortSignal.timeout(18000)])}),w=r.ok?await r.json():null,t=Date.now();
   if(weatherController756!==c||c.signal.aborted||document.hidden||!inWindow(t))return;
   if(!w||!['ok','partial','unavailable'].includes(w.status)||!Number.isSafeInteger(w.checkedAt)||w.checkedAt>t+300000||t-w.checkedAt>300000||w.status==='unavailable')throw Error('weather');
   weatherDoc756=w;weatherError756=false;
  }catch{if(weatherController756===c&&!c.signal.aborted&&inWindow(Date.now())){weatherError756=true;weatherDue756=Date.now()+60000;}}
  finally{if(weatherController756===c){weatherController756=null;tvInfo756();}}
 }
 function tvPhase753(){const now=Date.now();$('refresh').disabled=!inWindow(now)||busy;$('tvPhase753').textContent=now<start?'開催前｜12月31日12:00 JST 開始予定':!inWindow(now)?'企画視聴期間終了・結果は特設へ':'開催予定期間中｜LIVE確認済みの配信のみ選局';}
 function tvAbort753(){tvSeq753++;tvController753?.abort();tvController753=null;weatherController756?.abort();weatherController756=null;busy=false;rankFresh=false;rankAt=0;liveRows719=[];batchLive724=null;stopMulti719();paintMulti719();tvPhase753();}
 async function tvLoad753(force=false){
  const now=Date.now();if(!inWindow(now)||document.hidden||busy||!force&&now<tvDue753)return;
  busy=true;tvDue753=now+30000;tvPhase753();const c=new AbortController(),seq=++tvSeq753;tvController753=c;
  const get=async path=>{try{const r=await fetch(path,{cache:'no-store',signal:AbortSignal.any([c.signal,AbortSignal.timeout(12000)])});return r.ok?await r.json():null;}catch{return null;}};
  try{
   const [event,batch]=await Promise.all([get('/api/kick-walking-2026'),get('/api/kick-walking-live')]);
   if(seq!==tvSeq753||c.signal.aborted||document.hidden||Date.now()>=end||Date.now()<start)return;
   if(event?.status==='ok'&&Array.isArray(event.updates)){const at=Date.now(),latest=validStage756(event.latest,at);if(event.latest!=null&&!latest||eventLatest756&&(!latest||latest.at<eventLatest756.at||latest.at===eventLatest756.at&&latest.confirmed<eventLatest756.confirmed)){eventError756=true;}else{eventLatest756=latest;eventChecked756=at;eventError756=false;data={latest:latest?{stage:latest.stage}:null};}}else eventError756=true;tvInfo756();
   if(!inWindow(Date.now())){tvAbort753();return;}
   batchLive724=batch;rankFresh=false;rankAt=0;liveRows719=[];
   if(!activeBatch724(Date.now())){
    const doc=await get('/api/home-ranking-data?lite=kick');
    if(seq!==tvSeq753||c.signal.aborted||document.hidden||!inWindow(Date.now()))return;
    const f=doc?.frames?.kick,at=Date.parse(f?.fetchedAt),t=Date.now();
    rankFresh=doc?.status==='ok'&&f?.status==='ok'&&f?.home===true&&!f.stale&&Array.isArray(f.entries)&&Number.isFinite(at)&&t-at>=-30000&&t-at<180000;
    rankAt=rankFresh?at:0;liveRows719=rankFresh?f.entries.slice(0,100):[];
   }
   $('updated').textContent=activeBatch724(Date.now())||rankFresh?'取得確認 '+fmt(Date.now())+' JST':'最新LIVE確認待ち';
  }finally{if(seq===tvSeq753){busy=false;tvController753=null;paintMulti719();tvPhase753();}}
 }
 $('refresh').onclick=()=>void tvLoad753(true);
 function tvTick753(){if(document.hidden)return;tvInfo756();if(!inWindow(Date.now())){if(tvController753||weatherController756||multiOpen719.size||multiAll719||batchLive724||rankFresh)tvAbort753();else{paintMulti719();tvPhase753();}return;}paintMulti719();tvPhase753();void tvLoad753();void tvWeatherLoad756();void loadChat719();}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)tvAbort753();else{tvDue753=0;tvTick753();}});
 window.addEventListener('pagehide',()=>{clearInterval(tvTimer753);tvAbort753();});
 window.addEventListener('pageshow',e=>{if(e.persisted){clearInterval(tvTimer753);tvTimer753=setInterval(tvTick753,1000);tvDue753=0;tvTick753();}});
 document.addEventListener('fullscreenchange',()=>paintMulti719());tvTimer753=setInterval(tvTick753,1000);tvTick753();
 })();</script>`;
 return '<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KANACHINTV｜地獄の極寒ニートウォーキング</title><style>'+style+'[hidden]{display:none!important}main{max-width:1450px}.walk-multi-card719[data-tv-chrome765=true]{background:#111c23;color:#f3f7f9;border:1px solid #35515b;border-radius:10px;padding:0;gap:0;overflow:hidden;align-content:start;box-shadow:0 2px 7px #0d25341c}.walk-multi-card719[data-tv-chrome765=true][data-live=true]{border-color:#2c9b66}.walk-multi-card719[data-tv-chrome765=true] .walk-multi-name719{padding:8px 10px;background:#1a2b35;display:flex;align-items:center;flex-wrap:wrap;gap:5px 7px;min-width:0}.walk-multi-card719[data-tv-chrome765=true] .walk-multi-name719 strong{flex:1 1 100%;overflow-wrap:anywhere}.tv-live-badge765{font-size:11px;background:#465760;color:#fff;padding:2px 6px;border-radius:4px;font-weight:750}.tv-live-badge765[data-tv-live765=true]{background:#ad2434;color:#fff}.tv-player-clock765{font-size:11px;color:#aebfca;font-variant-numeric:tabular-nums}.walk-multi-card719[data-tv-chrome765=true]>small{padding:5px 10px;color:#aebfca;font-size:11px}.walk-multi-card719[data-tv-chrome765=true] .walk-multi-player719{border-radius:0;background:#080d11;text-align:center}.walk-multi-card719[data-tv-chrome765=true][data-live=true] .walk-multi-player719:empty{display:grid;place-items:center}.walk-multi-card719[data-tv-chrome765=true][data-live=true] .walk-multi-player719:empty:before{content:"KANACHINTV ｜ 視聴待機";color:#9cb0bd;font-size:12px}.walk-multi-card719[data-tv-chrome765=true] .walk-multi-actions719{padding:7px 9px;background:#172832;align-items:center;gap:5px}.walk-multi-card719[data-tv-chrome765=true] .walk-multi-actions719 button{border-color:#607e8b;background:#203741;color:#f3f7f9;padding:5px 7px;border-radius:5px;font-size:11px;min-height:30px}.walk-multi-card719[data-tv-chrome765=true] .walk-multi-actions719 button[aria-pressed=true]{background:#22753e;border-color:#57cf8d}.walk-multi-card719[data-tv-chrome765=true] .walk-multi-actions719 a{color:#b1e5c7;font-size:11px}.tv-full-note765{color:#d7c79b;flex-basis:100%;font-size:11px}.tv-full-note765:empty{display:none}.walk-multi-card719[data-tv-fit765=wide]{grid-column:span 2}.walk-multi-card719[data-tv-chrome765=true]:fullscreen{display:flex;flex-direction:column;height:100%;width:100%;border:0;border-radius:0;gap:0;background:#050807}.walk-multi-card719[data-tv-chrome765=true]:fullscreen .walk-multi-player719{flex:1;min-height:0;aspect-ratio:auto}.walk-multi-card719[data-tv-chrome765=true]:fullscreen .walk-multi-actions719{flex:none}.walk-multi-card719[data-tv-chrome765=true]:fullscreen .walk-multi-name719{flex:none}body[data-walk-video724=true] .walk-multi-card719[data-tv-fit765=wide]{grid-column:auto}body[data-walk-video724=true] .walk-multi-card719[data-tv-chrome765=true]{border:0;border-radius:0;box-shadow:none}@media(max-width:600px){.walk-multi-card719[data-tv-fit765=wide]{grid-column:auto}.tv-fit765{display:none!important}}.event-info-grid756{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.event-info-grid756 article{min-width:0;border:1px solid var(--line);border-radius:8px;padding:9px;background:#f2f8fb;overflow-wrap:anywhere}.event-info-grid756 h3{margin:0 0 3px}#tvOwnChatRows756{max-height:190px;min-height:64px;overflow-y:auto;overflow-x:hidden;padding:7px 12px 7px 28px;border:1px solid var(--line);border-radius:6px;margin:7px 0;overflow-wrap:anywhere}#tvOwnChatRows756 li{border-bottom:1px solid var(--line);padding:4px}#tvOwnChatRows756 li p{margin:2px 0}#tvOwnChatForm756{display:flex;flex-wrap:wrap;align-items:end;gap:7px}#tvOwnChatForm756 label{display:grid;flex:1;min-width:130px;font-size:12px}#tvOwnChatForm756 label:nth-child(2){flex:3}#tvOwnChatForm756 input{min-width:0;max-width:100%;padding:7px;border:1px solid var(--line);border-radius:5px;font:inherit}.event-info-grid756 p{font-size:13px;margin:3px 0}@media(max-width:650px){.event-info-grid756{grid-template-columns:1fr}.event-info-grid756 article{padding:7px}}#walkVideoBar724 a{font-size:12px}body[data-walk-video724="true"] #walkVideoBar724 a{color:#175e40}</style></head><body data-walking-tv753="true"><main>'+header+info+ownChat+referenceLinks+roster+multi+'</main>'+shared+runtime+'</body></html>';
}
