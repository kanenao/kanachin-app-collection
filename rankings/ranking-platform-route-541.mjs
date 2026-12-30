// Public canonical platform addresses for the V23 ranking.
export const RANKING_ORIGIN541='https://kanachin-app-collection.kanenao0224.workers.dev';
export const rankingPlatformPath541=p=>'/rankings/next/'+(p==='kick'?'kick':'niconico');
export function rankingPathPlatform541(url){
 const match=/^\/rankings\/next\/(niconico|nico|kick)\/?$/.exec(url.pathname);
 return match?(match[1]==='kick'?'kick':'nico'):null;
}
export function rankingQueryPlatform541(url){
 const q=url.searchParams.get('platform');
 return q==='kick'?'kick':q==='nico'||q==='niconico'?'nico':null;
}
export function rankingRoutePlatform541(url){return rankingPathPlatform541(url)||rankingQueryPlatform541(url);}
export function rankingCanonical541(url){
 const p=rankingRoutePlatform541(url);
 return RANKING_ORIGIN541+(p?rankingPlatformPath541(p):'/rankings/next');
}
export function rankingEntryHtml541(html,url){
 const watch=url.searchParams.get('watchOnly')==='1'?url.searchParams.get('watchPlatform'):null;
 const p=['nico','kick'].includes(watch)?watch:rankingRoutePlatform541(url)||'nico';
 const canonical='<link rel="canonical" href="'+rankingCanonical541(url)+'">';
 // The visible selector link works even before the page script initializes.
 let out=html.replace(/<body data-platform="(?:nico|kick)"/,'<body data-platform="'+p+'"')
  .replace(/(id="siteWatchDirectory422"[^>]*href=")\/rankings\/watch\?platform=(?:nico|kick)(")/,'$1/rankings/watch?platform='+p+'$2')
  .replace(/<title>[^<]*KANACHIN LIVE AI RANKING<\/title>/,'<title>'+(p==='kick'?'Kick':'ニコニコ生放送')+'｜KANACHIN LIVE AI RANKING</title>')
  .replace(/(button data-platform="nico" aria-pressed=")(?:true|false)(")/,'$1'+String(p==='nico')+'$2')
  .replace(/(button data-platform="kick" aria-pressed=")(?:true|false)(")/,'$1'+String(p==='kick')+'$2');
 const headEnd=out.indexOf('</head>');if(headEnd<0)return out;
 const head=out.slice(0,headEnd).replace(/<link\b[^>]*\brel=["']canonical["'][^>]*>/gi,'');
 return head+canonical+out.slice(headEnd);
}
