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
 let shared=source.slice(from,to);
 shared=replace(shared,"c.querySelector('img')?.getAttribute('src')","c.querySelector('img')?.getAttribute('data-src')");
 shared=replace(shared,"if(p.icon){const img=node('img');img.src=p.icon;img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';img.onerror=()=>img.remove();who.append(img);}",""); 
 shared=replace(shared,"const event=data?.latest;$('walkMultiProgress719').textContent=event?'公式進行：'+event.label+(event.area?'（公表エリア '+event.area+'）':'')+' ｜ '+event.summary+' ｜ 公表 '+fmt(event.reportedAt)+' JST':'進行：公式発表待ち（現在地の推測なし）';","const event=data?.latest;$('walkMultiProgress719').textContent=event&&['finished','canceled','stopped'].includes(event.stage)?'主催発表：終了・中止等。詳細は特設ページへ。':now<start?'開催前・予定 12月31日12時 JST':now>=end?'予定期間終了・結果は特設ページへ':'予定期間中｜現在の配信確認のみ。参加確定ではありません。';");
 let multi=section('walkMulti719');
 multi=replace(multi,'<h2>📺 参加予定者のマルチLIVE視聴</h2>','<h2>📺 参加予定者のマルチLIVE視聴</h2><button class="btn" id="refresh" type="button" disabled>更新</button>');
 multi=replace(multi,'<span id="walkVideoCount724"></span>','<span id="walkVideoCount724"></span><a class="btn" href="/KANACHINTV">KANACHINTVへ</a>');
 const header='<header><div class="eyebrow">KANACHINTV ｜ 期間限定の特設視聴</div><h1>地獄の極寒ニートウォーキング</h1><p id="tvPhase753" role="status">開催予定 12月31日12:00 JST〜1月1日23:59 JST</p><div class="links"><a class="btn" href="/KANACHINTV">← KANACHINTV</a><a class="btn" href="/rankings/kick-walking-2026">企画特設・結果を見る →</a></div><p>視聴は確認済みのKick公式プレイヤーを直接表示します。主催者・第三者投稿の参考参加予定者（23名＋主催者）のうちアカウント照合22件。実際の企画参加、現在地は判断しません。映像・音声の再配信、録画、保存を行いません。</p><p id="updated" role="status"></p></header>';
 const runtime=String.raw`
 let tvController753=null,tvTimer753=null,tvDue753=0,tvSeq753=0;
 function tvPhase753(){const now=Date.now();$('refresh').disabled=!inWindow(now)||busy;$('tvPhase753').textContent=now<start?'開催前｜12月31日12:00 JST 開始予定':!inWindow(now)?'企画視聴期間終了・結果は特設へ':'開催予定期間中｜LIVE確認済みの配信のみ選局';}
 function tvAbort753(){tvSeq753++;tvController753?.abort();tvController753=null;busy=false;rankFresh=false;rankAt=0;liveRows719=[];batchLive724=null;stopMulti719();paintMulti719();tvPhase753();}
 async function tvLoad753(force=false){
  const now=Date.now();if(!inWindow(now)||document.hidden||busy||!force&&now<tvDue753)return;
  busy=true;tvDue753=now+30000;tvPhase753();const c=new AbortController(),seq=++tvSeq753;tvController753=c;
  const get=async path=>{try{const r=await fetch(path,{cache:'no-store',signal:AbortSignal.any([c.signal,AbortSignal.timeout(12000)])});return r.ok?await r.json():null;}catch{return null;}};
  try{
   const [event,batch]=await Promise.all([get('/api/kick-walking-2026'),get('/api/kick-walking-live')]);
   if(seq!==tvSeq753||c.signal.aborted||document.hidden||Date.now()>=end||Date.now()<start)return;
   if(event?.status==='ok'&&Array.isArray(event.updates))data={latest:event.latest||null};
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
 function tvTick753(){if(document.hidden)return;if(!inWindow(Date.now())){if(tvController753||multiOpen719.size||multiAll719||batchLive724||rankFresh)tvAbort753();else{paintMulti719();tvPhase753();}return;}paintMulti719();tvPhase753();void tvLoad753();void loadChat719();}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)tvAbort753();else{tvDue753=0;tvTick753();}});
 window.addEventListener('pagehide',()=>{clearInterval(tvTimer753);tvAbort753();});
 window.addEventListener('pageshow',e=>{if(e.persisted){clearInterval(tvTimer753);tvTimer753=setInterval(tvTick753,1000);tvDue753=0;tvTick753();}});
 tvTimer753=setInterval(tvTick753,1000);tvTick753();
 })();</script>`;
 return '<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KANACHINTV｜地獄の極寒ニートウォーキング</title><style>'+style+'[hidden]{display:none!important}main{max-width:1450px}#walkVideoBar724 a{font-size:12px}body[data-walk-video724="true"] #walkVideoBar724 a{color:#175e40}</style></head><body data-walking-tv753="true"><main>'+header+roster+multi+'</main>'+shared+runtime+'</body></html>';
}
