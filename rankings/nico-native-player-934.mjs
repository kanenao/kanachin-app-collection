// Original browser player for rights-holder supplied, separately authorized media.
// No service-session extraction, cookies, server-side media fetch or re-streaming.
export function authorizedNicoSource934(raw){
 if(typeof raw!=='string'||raw.length>2000)return null;
 try{const u=new URL(raw.trim()),h=u.hostname.toLowerCase();
 if(u.protocol!=='https:'||u.username||u.password||u.hash||u.port||/(^|\.)(nicovideo\.jp|nimg\.jp|nico|kick\.com)$/.test(h)||! /\.(m3u8|mp4|webm)$/i.test(u.pathname))return null;
 return {href:u.href,hls:/\.m3u8$/i.test(u.pathname)};
 }catch{return null;}
}
export function nicoNativeHtml934(program,embedded=false){
 const id=/^lv\d{5,15}$/.test(program||'')?program:'';
 return '<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KANACHINTV｜独自プレーヤー</title><style>'+String.raw`
 :root{color-scheme:dark;font:16px system-ui,sans-serif;background:#0b1420;color:#ecf3fc}*{box-sizing:border-box}body{margin:0}header{background:#162638;border-bottom:3px solid #1689e8;padding:16px max(16px,calc((100% - 1080px)/2));display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}a{color:#8aceff}main{max-width:1080px;margin:auto;padding:20px 16px 40px}h1{font-size:24px;margin:0 0 10px}p{line-height:1.6;margin:8px 0;color:#b9ccdf}video{width:100%;aspect-ratio:16/9;display:block;background:#000;border:1px solid #28435c;border-radius:10px;object-fit:contain}form{background:#162638;border:1px solid #28435c;border-radius:10px;padding:16px;margin-top:16px}label{display:block;font-weight:600;margin-bottom:8px}input[type=url]{width:100%;padding:11px;background:#0b1420;color:white;border:1px solid #607c98;border-radius:6px;font:inherit}button{border:1px solid #517da1;border-radius:6px;padding:9px 14px;background:#1a3448;color:white;font:inherit;cursor:pointer}button[type=submit]{background:#0874cd;border-color:#0874cd}button:disabled{opacity:.5;cursor:default}.actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}#status{min-height:1.5em;color:#f8db8c}.consent{margin-top:14px;font-weight:400}small{color:#b9ccdf}
 body[data-embedded=true] header,body[data-embedded=true] h1{display:none}body[data-embedded=true] main{padding:8px;max-width:none}body[data-embedded=true] video{max-height:48vh;aspect-ratio:16/9}body[data-embedded=true] form{margin-top:8px;padding:10px}body[data-embedded=true] p{margin:5px 0;font-size:14px}body[data-embedded=true] .consent{margin-top:8px}
 `+'</style></head><body'+(embedded?' data-embedded="true"':'')+'><header><strong>▶ KANACHINTV</strong><a href="'+(id?'/KANACHINTV?platform=nico&amp;id='+id:'/KANACHINTV')+'">← ニコ生視聴画面</a></header><main><h1>独自プレーヤー'+(id?' ｜ '+id:'')+'</h1><p>配信者から外部再生の許可を得た直接映像URL専用です。ニコ生の視聴ページのURLから映像を抽出する機能はありません。</p><video id="video" controls playsinline preload="none" crossorigin="anonymous" controlslist="nodownload"></video><p id="status" role="status">再生する映像を選択してください。</p><form id="source" autocomplete="off"><label for="url">許可済み直接映像URL（HTTPS）</label><input id="url" type="url" required maxlength="2000" placeholder="https://配信者の映像サーバー/live.m3u8"><label class="consent"><input id="consent" type="checkbox" required> この映像の外部再生が配信者・権利者から許可されていることを確認しました。</label><small>HLS（ブラウザー対応時）、MP4、WebM。映像はブラウザーが直接受信し、このサイトのサーバーへ送信・保存しません。</small><div class="actions"><button type="submit">▶ 再生</button><button id="retry" type="button" disabled>再接続</button><button id="live" type="button" disabled>LIVE位置</button><button id="stop" type="button" disabled>停止</button><button id="full" type="button">全画面</button></div></form></main><script>'+authorizedNicoSource934.toString()+String.raw`
 const by=id=>document.getElementById(id),v=by('video'),status=msg=>by('status').textContent=msg;
 let active=null;
 const state=on=>{for(const id of ['retry','live','stop'])by(id).disabled=!on;};
 function stop(){active=null;v.pause();v.removeAttribute('src');v.load();state(false);}
 function start(source){stop();if(source.hls&&!v.canPlayType('application/vnd.apple.mpegurl')&&!v.canPlayType('application/x-mpegURL')){status('このブラウザーはHLSの標準再生に対応していません。対応ブラウザーまたは許可済みMP4/WebMをご利用ください。');return;}active=source;v.src=source.href;state(true);status('接続中…');v.play().catch(()=>{if(active===source)status('再生ボタンを押して開始してください。接続エラーの場合は配信元の許可・CORSを確認してください。');});}
 by('source').addEventListener('submit',e=>{e.preventDefault();if(!by('consent').checked)return;const source=authorizedNicoSource934(by('url').value);if(!source){status('許可済みHTTPSのHLS・MP4・WebM直接URLを入力してください。公式視聴ページやサービスの抽出URLは使えません。');return;}start(source);});
 by('retry').onclick=()=>{if(active&&by('consent').checked)start(active);};
 by('stop').onclick=()=>{stop();status('停止しました。');};by('consent').onchange=()=>{if(!by('consent').checked){stop();status('再生許可の確認が必要です。');}};
 by('live').onclick=()=>{if(active&&v.seekable.length){const i=v.seekable.length-1;v.currentTime=Math.max(v.seekable.start(i),v.seekable.end(i)-1);v.play().catch(()=>{});}};
 by('full').onclick=()=>{if(v.requestFullscreen)v.requestFullscreen().catch(()=>status('全画面に切り替えられませんでした。'));};
 v.addEventListener('playing',()=>{if(active)status('再生中');});v.addEventListener('waiting',()=>{if(active)status('バッファリング中…');});v.addEventListener('error',()=>{if(active)status('映像を再生できません。配信元の外部再生許可、CORS、形式、ブラウザー対応を確認してください。');});v.addEventListener('ended',()=>{if(active)status('映像が終了しました。');});window.addEventListener('pagehide',stop);
 `+'</script></body></html>';
}
export function nicoNativeRoute934(request){
 const u=new URL(request.url),headers={'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','content-security-policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; media-src https:; connect-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"};
 if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{...headers,allow:'GET, HEAD'}});
 const program=u.searchParams.get('program'),embed=u.searchParams.get('embed'),embedded=embed==='1';if([...u.searchParams.keys()].some(k=>!['program','embed'].includes(k))||u.searchParams.getAll('program').length>1||u.searchParams.getAll('embed').length>1||program!==null&&!/^lv\d{5,15}$/.test(program)||embed!==null&&(!embedded||!program))return new Response(null,{status:400,headers});
 if(embedded)headers['content-security-policy']=headers['content-security-policy'].replace("frame-ancestors 'none'","frame-ancestors 'self'");
 return new Response(request.method==='HEAD'?null:nicoNativeHtml934(program,embedded),{headers});
}
