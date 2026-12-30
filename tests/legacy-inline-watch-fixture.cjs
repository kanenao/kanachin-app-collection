// Some older regression suites specifically exercise the shared player's
// original embedded lifecycle and its interaction with ranking refresh/summons.
// Expose that internal entry point in the synthetic fixture only. Public
// navigation is independently exercised by watch-standalone-browser-721.mjs.
module.exports=function legacyInlineWatchFixture(html){
 const needle='function siteWatchInit347(){';
 if(html.split(needle).length!==2)throw Error('legacy player fixture boundary');
 return html.replace(needle,`window.__legacyWatchFixture={directory:()=>siteWatchDirectoryOpen422(platform),open:(id)=>{const row=(frames[platform]?.entries||[]).find(x=>x.id===id);if(!row)throw Error('fixture row missing');siteWatchOpen347(row,platform);}};
 `+needle);
};
