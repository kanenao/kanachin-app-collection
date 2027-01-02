// Original browser player for rights-holder supplied, separately authorized media.
// No service-session extraction, cookies, server-side media fetch or re-streaming.
export function authorizedNicoSource934(raw){
 if(typeof raw!=='string'||raw.length>2000)return null;
 try{const u=new URL(raw.trim()),h=u.hostname.toLowerCase().replace(/\.$/,'');
 if(u.protocol!=='https:'||u.username||u.password||u.hash||u.port||/(^|\.)(nicovideo\.jp|nimg\.jp|nico|kick\.com)$/.test(h)||! /\.(m3u8|mp4|webm)$/i.test(u.pathname))return null;
 return {href:u.href,hls:/\.m3u8$/i.test(u.pathname)};
 }catch{return null;}
}
export const NICO_HLS_ASSET936='/assets/nico-hls-1.7.5.min.js';
export const NICO_HLS_INTEGRITY936='sha256-9+IRm2ILnka3Zen7hcTvimKVsHzym4eQdCUQPXZRin8=';
// MSE requests are limited to the explicitly approved media origin, with no credentials,
// redirects, encryption key requests, or provider-session access.
export function authorizedHlsRequest936(context, init, source){
 try{
  const approved=authorizedNicoSource934(source),u=new URL(context.url),origin=approved&&new URL(approved.href).origin;
  if(!approved?.hls||u.origin!==origin||u.protocol!=='https:'||u.username||u.password||u.hash||u.port||context.type==='key'||context.keyInfo)throw Error('HLS resource not authorized');
  return Promise.resolve(new Request(u.href,{...init,method:'GET',credentials:'omit',mode:'cors',redirect:'error',referrerPolicy:'no-referrer'}));
 }catch(e){return Promise.reject(e);}
}
export function nicoNativeHtml934(program,embedded=false){
 const id=/^lv\d{5,15}$/.test(program||'')?program:'';
 return '<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KANACHINTV｜独自プレーヤー</title><style>'+String.raw`
 :root{color-scheme:dark;font:16px system-ui,sans-serif;background:#0b1420;color:#ecf3fc}*{box-sizing:border-box}body{margin:0}header{background:#162638;border-bottom:3px solid #1689e8;padding:16px max(16px,calc((100% - 1080px)/2));display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}a{color:#8aceff}main{max-width:1080px;margin:auto;padding:20px 16px 40px}h1{font-size:24px;margin:0 0 10px}p{line-height:1.6;margin:8px 0;color:#b9ccdf}video{width:100%;aspect-ratio:16/9;display:block;background:#000;border:1px solid #28435c;border-radius:10px;object-fit:contain}form{background:#162638;border:1px solid #28435c;border-radius:10px;padding:16px;margin-top:16px}label{display:block;font-weight:600;margin-bottom:8px}input[type=url]{width:100%;padding:11px;background:#0b1420;color:white;border:1px solid #607c98;border-radius:6px;font:inherit}button{border:1px solid #517da1;border-radius:6px;padding:9px 14px;background:#1a3448;color:white;font:inherit;cursor:pointer}button[type=submit]{background:#0874cd;border-color:#0874cd}button:disabled{opacity:.5;cursor:default}select{max-width:100%;padding:8px;background:#0b1420;color:white;border:1px solid #607c98;border-radius:6px;font:inherit}[hidden]{display:none!important}.actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}#status{min-height:1.5em;color:#f8db8c}.consent{margin-top:14px;font-weight:400}small{color:#b9ccdf}
 body[data-embedded=true] header,body[data-embedded=true] h1{display:none}body[data-embedded=true] main{padding:8px;max-width:none}body[data-embedded=true] video{max-height:48vh;aspect-ratio:16/9}body[data-embedded=true] form{margin-top:8px;padding:10px}body[data-embedded=true] p{margin:5px 0;font-size:14px}body[data-embedded=true] .consent{margin-top:8px}
 `+'</style></head><body'+(embedded?' data-embedded="true"':'')+'><header><strong>▶ KANACHINTV</strong><a href="'+(id?'/KANACHINTV?platform=nico&amp;id='+id:'/KANACHINTV')+'">← ニコ生視聴画面</a></header><main><h1>独自プレーヤー'+(id?' ｜ '+id:'')+'</h1><p>配信者から外部再生の許可を得た直接映像URL専用です。ニコ生の視聴ページのURLから映像を抽出する機能はありません。</p><video id="video" controls playsinline preload="none" crossorigin="anonymous" controlslist="nodownload"></video><p id="status" role="status">再生する映像を選択してください。</p><form id="source" autocomplete="off"><label for="url">許可済み直接映像URL（HTTPS）</label><input id="url" type="url" required maxlength="2000" placeholder="https://配信者の映像サーバー/live.m3u8"><label class="consent"><input id="consent" type="checkbox" required> この映像の外部再生が配信者・権利者から許可されていることを確認しました。</label><small>HLS（Chrome・EdgeのMSE対応環境／Safariの標準再生）、MP4、WebM。外部再生許可・CORSが必要です。MSEでは同一配信元の非暗号化HLSのみ対応します。映像はブラウザーが直接受信し、サーバーへ送信・保存しません。</small><p id="engine" role="status">再生方式：未選択</p><label id="qualityLabel" hidden for="quality">画質 <select id="quality"><option value="-1">自動</option></select></label><div class="actions"><button type="submit">▶ 再生</button><button id="retry" type="button" disabled>再接続</button><button id="live" type="button" disabled>LIVE位置</button><button id="stop" type="button" disabled>停止</button><button id="full" type="button">全画面</button></div></form></main><script>'+authorizedNicoSource934.toString()+'\n'+authorizedHlsRequest936.toString()+'\nconst NICO_HLS_ASSET936='+JSON.stringify(NICO_HLS_ASSET936)+';\nconst NICO_HLS_INTEGRITY936='+JSON.stringify(NICO_HLS_INTEGRITY936)+';\n'+String.raw`
 const by=id=>document.getElementById(id),v=by('video'),status=msg=>by('status').textContent=msg;
 let active=null,engine=null,generation=0,library=null;
 const state=on=>{for(const id of ['retry','live','stop'])by(id).disabled=!on;};
 const engineLabel=name=>by('engine').textContent='再生方式：'+name;
 function clearQuality(){by('qualityLabel').hidden=true;by('quality').replaceChildren(new Option('自動','-1'));}
 function clearMedia(){const old=engine;engine=null;old?.destroy();v.pause();v.removeAttribute('src');v.load();clearQuality();}
 function stop(){generation++;active=null;clearMedia();state(false);engineLabel('未選択');}
 function loadHls(){if(window.Hls?.version==='1.7.5')return Promise.resolve(window.Hls);if(library)return library;library=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=NICO_HLS_ASSET936;s.integrity=NICO_HLS_INTEGRITY936;s.crossOrigin='anonymous';s.referrerPolicy='no-referrer';s.onload=()=>window.Hls?.version==='1.7.5'?resolve(window.Hls):reject(Error('HLS engine version'));s.onerror=()=>reject(Error('HLS engine unavailable'));document.head.append(s);}).catch(e=>{library=null;throw e;});return library;}
 function tryPlay(seq){v.play().catch(()=>{if(generation===seq&&active)status('映像の再生ボタンを押してください。接続エラーの場合は配信元の許可・CORSを確認してください。');});}
 function nativeSource(source,seq){engineLabel(source.hls?'ブラウザー標準HLS':'ブラウザー標準');v.src=source.href;status('接続中…');tryPlay(seq);}
 async function start(source){
  stop();const seq=generation;active=source;state(true);status('接続中…');
  if(!source.hls){nativeSource(source,seq);return;}
  const native=!!(v.canPlayType('application/vnd.apple.mpegurl')||v.canPlayType('application/x-mpegURL'));
  // Safari's established native HLS remains available. Other browsers load the pinned local MSE library only after consent.
  if(native){nativeSource(source,seq);return;}
  engineLabel('HLS.js 準備中');status('HLS再生機能を読み込み中…');
  try{
   const Hls=await loadHls();if(generation!==seq||!active||!by('consent').checked)return;
   if(!Hls.isSupported())throw Error('MSE unsupported');
   const hls=new Hls({enableWorker:false,progressive:true,emeEnabled:false,enableInterstitialPlayback:false,backBufferLength:30,maxBufferLength:20,maxMaxBufferLength:45,capLevelToPlayerSize:true,fetchSetup:(context,init)=>authorizedHlsRequest936(context,init,source.href),xhrSetup:()=>Promise.reject(Error('credential-free Fetch required'))});
   engine=hls;engineLabel('HLS.js 1.7.5 / MSE');status('HLS接続中…');
   const current=()=>generation===seq&&engine===hls&&active;
   hls.on(Hls.Events.MEDIA_ATTACHED,()=>{if(current())hls.loadSource(source.href);});
   hls.on(Hls.Events.MANIFEST_PARSED,()=>{if(!current())return;clearQuality();if(hls.levels.length>1){hls.levels.forEach((l,i)=>by('quality').add(new Option(l.height?l.height+'p':Math.round(l.bitrate/1000)+' kbps',String(i))));by('qualityLabel').hidden=false;}status('映像の準備中…');tryPlay(seq);});
   hls.on(Hls.Events.ERROR,(_event,d)=>{if(!current()||!d.fatal)return;clearMedia();status('HLSを再生できません。配信元のCORS・同一配信元・非暗号化形式をご確認ください。再接続できます。');});
   hls.attachMedia(v);
  }catch{if(generation===seq&&active){clearMedia();engineLabel('HLS利用不可');status('このブラウザーでHLS再生機能を利用できません。MP4/WebMまたはHLS対応ブラウザーをご利用ください。');}}
 }
 by('quality').onchange=()=>{if(engine){const i=Number(by('quality').value);if(Number.isInteger(i)&&i>=-1&&i<engine.levels.length)engine.currentLevel=i;}};
 by('source').addEventListener('submit',e=>{e.preventDefault();if(!by('consent').checked)return;const source=authorizedNicoSource934(by('url').value);if(!source){status('許可済みHTTPSのHLS・MP4・WebM直接URLを入力してください。公式視聴ページやサービスの抽出URLは使えません。');return;}start(source);});
 by('retry').onclick=()=>{if(active&&by('consent').checked)start(active);};
 by('stop').onclick=()=>{stop();status('停止しました。');};by('consent').onchange=()=>{if(!by('consent').checked){stop();status('再生許可の確認が必要です。');}};
 by('live').onclick=()=>{if(active&&v.seekable.length){const i=v.seekable.length-1,edge=engine?.liveSyncPosition;v.currentTime=Number.isFinite(edge)?Math.min(v.seekable.end(i),Math.max(v.seekable.start(i),edge)):Math.max(v.seekable.start(i),v.seekable.end(i)-1);v.play().catch(()=>{});}};
 by('full').onclick=()=>{if(v.requestFullscreen)v.requestFullscreen().catch(()=>status('全画面に切り替えられませんでした。'));};
 v.addEventListener('playing',()=>{if(active)status('再生中');});v.addEventListener('waiting',()=>{if(active)status('バッファリング中…');});v.addEventListener('error',()=>{if(active)status('映像を再生できません。配信元の外部再生許可、CORS、形式、ブラウザー対応を確認してください。');});v.addEventListener('ended',()=>{if(active)status('映像が終了しました。');});window.addEventListener('pagehide',stop);
 `+'</script></body></html>';
}
export function nicoNativeRoute934(request){
 const u=new URL(request.url),headers={'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','content-security-policy':"default-src 'none'; script-src 'unsafe-inline' 'self'; style-src 'unsafe-inline'; media-src https: blob:; connect-src https:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"};
 if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{...headers,allow:'GET, HEAD'}});
 const program=u.searchParams.get('program'),embed=u.searchParams.get('embed'),embedded=embed==='1';if([...u.searchParams.keys()].some(k=>!['program','embed'].includes(k))||u.searchParams.getAll('program').length>1||u.searchParams.getAll('embed').length>1||program!==null&&!/^lv\d{5,15}$/.test(program)||embed!==null&&(!embedded||!program))return new Response(null,{status:400,headers});
 if(embedded)headers['content-security-policy']=headers['content-security-policy'].replace("frame-ancestors 'none'","frame-ancestors 'self'");
 return new Response(request.method==='HEAD'?null:nicoNativeHtml934(program,embedded),{headers});
}
