// The fingerprint tracks exactly the bundled V23 HTML, not mutable ranking data,
 // server health, or user-specific HTML injected after this source.
export const RANKING_UI_PLACEHOLDER565='__RANKING_UI_VERSION565__';
export function createRankingUiVersion565(html){
 if(typeof html!=='string'||!html.includes(RANKING_UI_PLACEHOLDER565))throw Error('ranking UI source missing version marker');
 let promise=null;
 return ()=>promise||(promise=crypto.subtle.digest('SHA-256',new TextEncoder().encode(html)).then(bytes=>Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('')));
}
export function withRankingUiVersion565(html,version){
 if(typeof html!=='string'||typeof version!=='string'||!/^[a-f0-9]{64}$/.test(version))throw Error('invalid UI fingerprint');
 return html.replace(RANKING_UI_PLACEHOLDER565,version);
}
