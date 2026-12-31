// Temporary KANACHINTV event viewer. Share the special-page roster and verified
// multi-player implementation rather than maintaining a second live identity set.
export function walkingTvHtml753(source){
 const section=id=>{const begin=source.indexOf('<section id="'+id+'"'),end=source.indexOf('</section>',begin);if(begin<0||end<0)throw Error('walking section '+id);return source.slice(begin,end+10);};
 const style=source.match(/<style>([\s\S]*?)<\/style>/)?.[1],from=source.indexOf("<script>(()=>{'use strict';"),to=source.indexOf('function draw(){',from);
 if(!style||from<0||to<0)throw Error('walking shared player boundary');
 const replace=(s,a,b)=>{if(s.split(a).length!==2)throw Error('walking shared marker');return s.replace(a,b);};
 // Inert roster provenance is kept in the DOM for the existing exact ID checks.
 // No profile or player request is made from this page before the event window.
 const participantSection=section('plannedParticipants711');
 const geoStart854=source.indexOf('<section class="geo-route442"'),geoEnd854=source.indexOf('</section>',geoStart854);if(geoStart854<0||geoEnd854<0)throw Error('walking map section');
 const geo854='<div id="tvGeo854" aria-label="ウォーキング独自マップ・リアルタイム進捗">'+source.slice(geoStart854,geoEnd854+10).replace(/<button class="btn primary" id="officialGeoShow442"[\s\S]*?<\/button>/,'')+'</div>';
 const roster='<section hidden id="plannedParticipants711">'+[...participantSection.matchAll(/<article class="planned-card711" data-profile="(?:verified|unconfirmed)">[\s\S]*?<\/article>/g)].map(m=>m[0].replace(/<img src=/g,'<img data-src=')).join('')+'</section>';
 let shared=source.slice(from,to);
 shared=replace(shared,"c.querySelector('img')?.getAttribute('src')","c.querySelector('img')?.getAttribute('data-src')");
 shared=replace(shared,"const event=data?.latest;$('walkMultiProgress719').textContent=event?'公式進行：'+event.label+(event.area?'（公表エリア '+event.area+'）':'')+' ｜ '+event.summary+' ｜ 公表 '+fmt(event.reportedAt)+' JST':'進行：公式発表待ち（現在地の推測なし）';","const event=data?.latest;$('walkMultiProgress719').textContent=event&&['finished','canceled','stopped'].includes(event.stage)?'主催発表：終了・中止等。詳細は特設ページへ。':now<start?'開催前・予定 12月31日12時 JST':now>=end?'予定期間終了・結果は特設ページへ':'予定期間中｜現在の配信確認のみ。参加確定ではありません。';");
 let multi=section('walkMulti719');
 multi=replace(multi,'<h2>📺 KANACHINTV専用マルチプレーヤー</h2>','<h2>📺 KANACHINTV専用マルチプレーヤー</h2><button class="btn" id="refresh" type="button" disabled>更新</button>');
 multi=replace(multi,'<span id="walkVideoCount724"></span>','<span id="walkVideoCount724"></span><a class="btn" href="/KANACHINTV">KANACHINTVへ</a>');
 const header='<header><div class="eyebrow">KANACHINTV ｜ 期間限定の特設視聴</div><h1>地獄の極寒ニートウォーキング</h1><p id="tvPhase753" role="status">開催予定 12月31日12:00 JST〜1月1日23:59 JST</p><div id="tvCountdown790" class="tv-countdown790" aria-label="開始予定カウントダウン"><span class="tv-countdown-date790">開始予定：2026年12月31日（木）12:00 JST</span><span id="tvCountdownLabel790">開始予定まで</span><strong id="tvCountdownValue790" role="timer" aria-live="off">時刻確認中</strong><span class="tv-countdown-date790" id="tvCountdownBasis792">日本時間（JST）</span></div><div class="links"><a class="btn" href="/KANACHINTV">← KANACHINTV</a><a class="btn" href="/rankings/kick-walking-2026">企画特設・結果を見る →</a><a class="btn" href="#providedParticipants824">参加者一覧（62名） ↓</a></div><p>視聴は確認済みのKick公式プレイヤーを直接表示します。第三者投稿の参考19名＋利用者提供の関連視聴候補3名＋サポート役3名＋主催者。マルチ視聴対象のアカウント照合26件。実際の企画参加、現在地は判断しません。映像・音声の再配信、録画、保存を行いません。</p><p id="updated" role="status"></p></header>';
 const info='<section id="eventLive756" aria-label="企画リアルタイム情報"><div class="bar"><h2>企画リアルタイム情報</h2><a href="/rankings/kick-walking-2026">公式告知・結果・地図の特設へ →</a></div><div class="event-info-grid756"><article><div id="walkAuto866" hidden><h3>自動速報</h3><div id="walkHeadline866" role="status"></div><details hidden><summary>公式距離の履歴（確認時刻）</summary><div id="walkChanges866"></div></details></div><h3>主催の公表・開催進行</h3><p id="eventPhase756" role="status">開催前・公式進行発表待ち</p><p class="muted" id="eventCheck756">確認時刻：未取得</p><div class="walk-distance-card845" hidden style="margin:8px 0;padding:8px 10px;border-radius:8px;background:#eef8f1;color:#164e35;border:1px solid #80b395;overflow-wrap:anywhere"><strong class="walk-distance-text845"></strong><progress class="walk-distance-bar845" aria-label="企画全体の累計距離の進捗" max="100" value="0" style="display:block;width:100%;height:14px;accent-color:#2b8b4e;margin-top:5px"></progress><small>出典：<a href="https://kickers.tokyo/news/122" target="_blank" rel="noopener noreferrer">キッカーズ公式サイト</a>の公表値と利用者提供の累計距離を区別して表示。全長約77kmは予定ルート基準。現在地の推定ではありません。</small></div><p class="walkReferenceCard835" id="walkReferenceProgress830" role="status" aria-live="polite" hidden></p><details id="pastReports866" hidden><summary>参考情報の履歴</summary><p class="muted" id="walkReferenceHistory839"></p></details><p class="muted">速報は約5秒ごとに確認。公式距離の取得間隔は負荷に応じて変わります。配信状況は約30秒ごとに確認します。参考速報は提供情報で、主催公式発表ではありません。表示時刻は提供時刻です。</p></article><article><h3>気象庁｜予定地域の気象</h3><p id="weatherTemps756" role="status">開催期間中に取得します</p><p id="weatherForecast756" class="muted">天気予報：未取得</p><p id="weatherCheck756" class="muted">確認時刻：未取得</p><p class="muted">約5分ごとに固定観測所の実測と予報を確認。参加者の現在地ではありません。</p></article></div></section>';
 const runtime=String.raw`
 let hostWatch792=null,hostProof792=false;let tvController753=null,tvTimer753=null,tvDue753=0,tvSeq753=0;
 let eventChecked756=0,eventError756=false,eventLatest756=null,weatherDue756=0,weatherController756=null,weatherDoc756=null,weatherError756=false;
 const stageNames756={broadcast:'公式企画配信開始（出発・進行未確認）',started:'開始確認',walking:'移動中の公表',rest:'休憩の公表',arrived:'到着の公表',finished:'終了確認',canceled:'中止の公表',stopped:'中断の公表'};
 const stationNames756={'54841':'湯沢','54676':'十日町（近隣参考）','54616':'小出','54501':'長岡'};
 function infoText756(id,v){const n=$(id);if(n.textContent!==v)n.textContent=v;}
 function validStage756(v,now){const at=v?.reportedAt,confirmed=v?.confirmedAt;return Object.hasOwn(stageNames756,v?.stage||'')&&Number.isSafeInteger(at)&&Number.isSafeInteger(confirmed)&&at>=Date.parse('2026-12-17T00:00:00+09:00')&&at<=now+30000&&confirmed>=at&&confirmed<=now+30000?{stage:v.stage,at,confirmed}:null;}
 function tvInfo756(){
  ownControls756();const now=Date.now(),before=now<start,ended=now>=end||['finished','canceled','stopped'].includes(data?.latest?.stage),at=eventLatest756?.at;
  infoText756('eventPhase756',before?'開催前｜12月31日12:00 JST 開始予定':at?stageNames756[eventLatest756.stage]+' ｜ '+(eventLatest756.stage==='broadcast'?'配信開始 ':'公表 ')+fmt(at)+' JST'+(eventError756?'（前回確認）':''):ended?'予定期間終了・公式結果未確認':eventError756?'主催の公表情報を取得できません':'予定期間中・主催の公表待ち');
  const reference=activeReference866(walkReference830(data,now),now);$('walkReferenceProgress830').hidden=!reference;infoText756('walkReferenceProgress830',walkReferenceText830(reference));const refHistory=visibleHistory866(data,now);$('pastReports866').hidden=!refHistory;infoText756('walkReferenceHistory839',refHistory);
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
 function hostObserve792(batch,now){
  hostProof792=false;
  if(!inWindow(now)||batch?.schema!==1||typeof batch.partial!=='boolean'||batch.status!=='ok'||batch.source!=='official-user-batch'||batch.requested!==multiRoster719.filter(p=>p.slug).length||!Number.isSafeInteger(batch.checkedAt)||batch.checkedAt<start||batch.checkedAt>now||now-batch.checkedAt>=90000||!Array.isArray(batch.rows)||batch.rows.length>multiRoster719.filter(p=>p.slug).length)return;
  const hits=batch.rows.filter(r=>r?.slug==='yokoyamamidori'||r?.accountId==='56511144'),r=hits.length===1?hits[0]:null,at=Date.parse(r?.startedAt);
  const verified=r?.slug==='yokoyamamidori'&&r.accountId==='56511144'&&typeof r.streamKey==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(r.streamKey)&&Number.isFinite(at)&&at>0&&at<=batch.checkedAt;
  if(hostWatch792?.stop||hostWatch792&&batch.checkedAt<hostWatch792.last)return;
  if(verified){
   if(hostWatch792&&(hostWatch792.key!==r.streamKey||hostWatch792.at!==at)){if(!batch.partial&&hostWatch792.key!==r.streamKey&&at>=hostWatch792.last){hostWatch792.stop=batch.checkedAt;hostWatch792.reason='配信枠切替の確認時点';}return;}
   if(!hostWatch792)hostWatch792={key:r.streamKey,at,basis:Math.max(start,at),last:batch.checkedAt,stop:0,reason:''};
   hostWatch792.last=batch.checkedAt;hostProof792=true;
  }else if(hits.length===0&&!batch.partial&&hostWatch792&&batch.checkedAt>hostWatch792.last){hostWatch792.stop=batch.checkedAt;hostWatch792.reason='横山緑の配信終了を確認した時点';}
 }
 function hostTimer792(now){
  const elapsed=walkBroadcastClock824(now);
  if(elapsed){infoText756('tvCountdownLabel790','横山緑｜公式配信開始からの経過時間');infoText756('tvCountdownValue790',elapsed.value);infoText756('tvCountdownBasis792',new Date(elapsed.at+32400000).toISOString().slice(11,19)+' JSTの公式配信開始を基準 ｜ '+elapsed.status+'（実歩行時間ではありません）');return true;}
  const terminal=['finished','canceled','stopped'].includes(data?.latest?.stage),h=hostWatch792;
  if(now<start)return false;
  if(!h)return false;
  if(!h.stop&&(terminal||now>=end)){h.stop=terminal?Math.max(h.basis,Math.min(now,Number.isSafeInteger(eventLatest756?.at)?eventLatest756.at:now)):end;h.reason=terminal?'主催公表の時点・計測終了':'開催予定期限・計測終了';}
  const fresh=hostProof792&&now-h.last<90000&&now>=h.last,point=h.stop|| (fresh?now:h.last),sec=Math.max(0,Math.floor((point-h.basis)/1000)),hours=Math.floor(sec/3600),minutes=Math.floor(sec%3600/60),secs=sec%60;
  infoText756('tvCountdownLabel790','横山緑 LIVE確認後の経過時間');
  infoText756('tvCountdownValue790',[hours,minutes,secs].map(v=>String(v).padStart(2,'0')).join(':'));
  infoText756('tvCountdownBasis792',(h.at<start?'企画開始予定12:00から':'確認済み配信開始時刻から')+' ｜ '+(h.stop?h.reason+' '+fmt(h.stop)+' JST':fresh?'LIVE確認 '+fmt(h.last)+' JST':'最新LIVE未確認・最終確認時点 '+fmt(h.last)+' JST'));
  return true;
 }
 function tvPhase753(){const now=Date.now();const terminal=['finished','canceled','stopped'].includes(data?.latest?.stage);const seconds=Math.max(0,Math.ceil((start-now)/1000));const days=Math.floor(seconds/86400),hours=Math.floor(seconds%86400/3600),minutes=Math.floor(seconds%3600/60),secs=seconds%60;const clock=[hours,minutes,secs].map(v=>String(v).padStart(2,'0')).join(':');if(!hostTimer792(now)){infoText756('tvCountdownBasis792',now<start?'日本時間（JST）':terminal||now>=end?'主催者の公表は特設ページで確認できます。':'横山緑の公式LIVE情報を確認後、経過時間に切替。');infoText756('tvCountdownLabel790',terminal?'主催公表':now>=end?'予定期間':now<start?'開始予定まで':'開催予定期間内');infoText756('tvCountdownValue790',terminal?(data.latest.stage==='canceled'?'中止の公表':data.latest.stage==='stopped'?'中断の公表':'終了確認'):now>=end?'予定期間終了':now<start?(days?days+'日 ':'')+clock:eventLatest756?stageNames756[eventLatest756.stage]:'公式進行確認中');}$('refresh').disabled=!inWindow(now)||busy;$('tvPhase753').textContent=now<start?'開催前｜12月31日12:00 JST 開始予定':!inWindow(now)?'企画視聴期間終了・結果は特設へ':'開催予定期間中｜LIVE確認済みの配信のみ選局';}
 function tvPause806(){tvSeq753++;tvController753?.abort();tvController753=null;weatherController756?.abort();weatherController756=null;busy=false;pauseWalk806();paintMulti719();tvPhase753();}
 function tvAbort753(){tvSeq753++;hostProof792=false;tvController753?.abort();tvController753=null;weatherController756?.abort();weatherController756=null;busy=false;rankFresh=false;rankAt=0;liveRows719=[];batchLive724=null;stopMulti719();paintMulti719();tvPhase753();}
 function acceptEventNews862(event){
   if(event?.status==='ok'&&Array.isArray(event.updates)){const at=Date.now(),latest=validStage756(event.latest,at);if(event.latest!=null&&!latest||eventLatest756&&(!latest||latest.at<eventLatest756.at||latest.at===eventLatest756.at&&latest.confirmed<eventLatest756.confirmed)){eventError756=true;}else{eventLatest756=latest;eventChecked756=at;eventError756=false;const broadcastAt=walkBroadcastAt824(event,at),broadcast=broadcastAt?event.updates.find(r=>r.stage==='broadcast'&&r.source==='https://kick.com/yokoyamamidori'&&r.area===null&&r.reportedAt===broadcastAt&&Number.isSafeInteger(r.confirmedAt)&&r.confirmedAt>=broadcastAt&&r.confirmedAt<=at):null;data={latest:latest?{stage:latest.stage}:null,updates:broadcast?[{stage:'broadcast',area:null,source:'https://kick.com/yokoyamamidori',reportedAt:broadcastAt,confirmedAt:broadcast.confirmedAt}]:(data?.updates||[]),referenceProgress:walkReference830(event,at),referenceUpdates:walkReferenceHistory839(event,at)};}}else eventError756=true;if(eventError756)newsFail831();else newsAccept831(event,Date.now());paintNews831();tvInfo756();tvPhase753();
 }
 async function tvLoad753(force=false){
  const now=Date.now();if(!inWindow(now)||document.hidden||busy||!force&&now<tvDue753)return;
  busy=true;tvDue753=now+30000;tvPhase753();const c=new AbortController(),seq=++tvSeq753;tvController753=c;
  const get=async path=>{try{const r=await fetch(path,{cache:'no-store',signal:AbortSignal.any([c.signal,AbortSignal.timeout(12000)])});return r.ok?await r.json():null;}catch{return null;}};
  try{
   const eventRequest=fetchEventNews847(),batchRequest=get('/api/kick-walking-live');
   // A slow official live-list response must not delay the already received reference update.
   const event=await eventRequest;
   if(seq!==tvSeq753||c.signal.aborted||document.hidden||Date.now()>=end||Date.now()<start)return;
   acceptEventNews862(event);
   if(!inWindow(Date.now())){tvAbort753();return;}
   const batch=await batchRequest;
   if(seq!==tvSeq753||c.signal.aborted||document.hidden||!inWindow(Date.now()))return;
   hostObserve792(batch,Date.now());adoptSupport854(batch,Date.now());
   // Commit a verified replacement atomically. While a fallback is pending or
   // unavailable, keep only the prior evidence within its original freshness limit.
   if(activeBatch724(Date.now(),batch)){batchLive724=batch;rankFresh=false;rankAt=0;liveRows719=[];}
   else{
    const doc=await get('/api/home-ranking-data?lite=kick');
    if(seq!==tvSeq753||c.signal.aborted||document.hidden||!inWindow(Date.now()))return;
    const f=doc?.frames?.kick,at=Date.parse(f?.fetchedAt),t=Date.now();
    const fresh842=doc?.status==='ok'&&f?.status==='ok'&&f?.home===true&&!f.stale&&Array.isArray(f.entries)&&Number.isFinite(at)&&t-at>=-30000&&t-at<180000;
    if(fresh842){batchLive724=batch;rankFresh=true;rankAt=at;liveRows719=f.entries.slice(0,100);}
    else if(!activeBatch724(t)&&(!rankFresh||!rankAt||t-rankAt>=180000)){batchLive724=batch;rankFresh=false;rankAt=0;liveRows719=[];}
   }
   $('updated').textContent=activeBatch724(Date.now())||rankFresh?'取得確認 '+fmt(Date.now())+' JST':'最新LIVE確認待ち';
  }finally{if(seq===tvSeq753){busy=false;tvController753=null;paintMulti719();tvPhase753();void refreshSupport849();}}
 }
 let tvMapNear855=false;
 function tvMapLoad854(){const details=$('tvGeo854');if(!details||document.hidden||!inWindow(Date.now())||!tvMapNear855)return;const images=[...details.querySelectorAll('img[data-tile]')].filter(img=>!img.getAttribute('src'));if(!images.length)return;let count=0,fail=0;const status=$('officialGeoStatus442');status.textContent='地理院地図を取得中';const done=()=>{if(++count===images.length)status.textContent=fail?'地図の一部を取得できません。予定ルートは表示しています。':'地理院地図を表示中';};for(const img of images){img.addEventListener('load',done,{once:true});img.addEventListener('error',()=>{fail++;img.hidden=true;done();},{once:true});img.src=img.dataset.tile;}}
 if('IntersectionObserver' in window){const tvMapObserver855=new IntersectionObserver(entries=>{tvMapNear855=entries.some(e=>e.isIntersecting);if(tvMapNear855){tvMapLoad854();newsOnlyDue847=0;void refreshNewsOnly847();}},{rootMargin:'150px'});tvMapObserver855.observe($('tvGeo854'));}else{tvMapNear855=true;}
 $('refresh').onclick=()=>{eventNewsCacheAt847=0;newsOnlyDue847=0;void refreshNewsOnly847();void tvLoad753(true);};
 function tvTick753(){if(document.hidden){paintMulti719();return;}tvInfo756();if(!inWindow(Date.now())){if(tvController753||weatherController756||multiOpen719.size||multiAll719||batchLive724||rankFresh)tvAbort753();else{paintMulti719();tvPhase753();}return;}paintMulti719();tvPhase753();tvMapLoad854();void refreshNewsOnly847();void tvLoad753();void tvWeatherLoad756();void loadChat719();}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)tvPause806();else{tvDue753=0;tvTick753();tvMapLoad854();}});
 window.addEventListener('pagehide',()=>{clearInterval(tvTimer753);tvPause806();});
 window.addEventListener('pageshow',e=>{if(e.persisted){clearInterval(tvTimer753);tvTimer753=setInterval(tvTick753,1000);tvDue753=0;tvTick753();}});
 tvTimer753=setInterval(tvTick753,1000);tvTick753();
 })();</script>`;
 return '<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KANACHINTV｜地獄の極寒ニートウォーキング</title><style>'+style+'[hidden]{display:none!important}main{max-width:1450px}.event-info-grid756{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.event-info-grid756 article{min-width:0;border:1px solid var(--line);border-radius:8px;padding:9px;background:#f2f8fb;overflow-wrap:anywhere}#walkAuto866{background:#e5f5ed;border-left:4px solid #14815c;color:#104836;padding:8px 10px;margin-bottom:10px;border-radius:6px;font-size:14px;line-height:1.55}#walkAuto866 h3{font-size:12px;color:#136346}#walkHeadline866{font-weight:700}#walkAuto866 details{font-size:12px;margin-top:5px}#walkAuto866 summary{cursor:pointer}#walkChanges866{white-space:pre-line;font-variant-numeric:tabular-nums}.event-info-grid756 h3{margin:0 0 3px} .event-info-grid756 p{font-size:13px;margin:3px 0}.event-info-grid756 .walkReferenceCard835{margin:10px 0;padding:10px 12px;border:1px solid #bd7b14;border-left:5px solid #bd7b14;border-radius:7px;background:#fff4da;color:#5c3500;font-size:clamp(14px,2.4vw,17px);font-weight:750;line-height:1.5;overflow-wrap:anywhere}@media(max-width:650px){.event-info-grid756{grid-template-columns:1fr}.event-info-grid756 article{padding:7px}}.tv-countdown790{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;background:#eef8f3;color:#164e39;border:1px solid #78ad97;border-left:5px solid #21885d;border-radius:9px;padding:10px 14px;margin:8px 0 12px;font-weight:700;min-width:0}.tv-countdown-date790{flex:1 1 100%;font-size:13px}#tvCountdownLabel790{font-size:14px}#tvCountdownValue790{font-size:clamp(22px,4vw,34px);font-variant-numeric:tabular-nums;line-height:1.15;overflow-wrap:anywhere}#walkVideoBar724 a{font-size:12px}body[data-walk-video724="true"] #walkVideoBar724 a{color:#175e40}#tvEventMap855{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:12px;align-items:start;margin:12px 0}#tvEventMap855>section,#tvGeo854>section{margin:0;min-width:0}#tvGeo854 .geo-map442{max-width:480px;width:100%;margin:8px auto}#tvEventMap855 .event-info-grid756{grid-template-columns:1fr}#tvGeo854 .walk-geo-reference853{font-size:14px!important}@media(max-width:850px){#tvEventMap855{grid-template-columns:1fr}#tvGeo854 .geo-map442{max-width:420px}}body[data-walk-video724="true"] #tvEventMap855{display:none!important}</style></head><body data-walking-tv753="true"><main>' +header+'<div id="tvEventMap855">'+info+geo854+'</div>'+roster+multi+section('providedParticipants824')+'</main>'+shared+runtime+'</body></html>';
}
