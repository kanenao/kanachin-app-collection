// Reversible publication hold. Resume only after the owner approves a reviewed newsroom release.
export const EDITORIAL_PAUSED803=true;
const metrics=new Set(['aiArticle','aiNews','aiPaper','ai-article','ai-news','ai-paper','ai-newspaper']);
export function pausedEditorialRoute803(url){
 if(!EDITORIAL_PAUSED803)return false;
 const path=url.pathname.replace(/\/$/,'');
 if(/^\/rankings\/(?:next\/)?(?:ai-article|ai-news|ai-paper|ai-newspaper|aiArticle|aiNews|aiPaper)$/.test(path)||/^\/rankings\/live-reporter(?:-[a-z0-9_-]+)?(?:\.html)?$/.test(path))return true;
 const ranking=/^\/rankings(?:\/next(?:\.html|\/(?:nico|niconico|kick))?|\/v23\.html)?$/.test(path)||path==='/live-ranking'||path==='/api/ranking-page';
 return ranking&&url.searchParams.getAll('metric').some(x=>metrics.has(x));
}
export function pauseDeskPayload803(doc){
 if(!EDITORIAL_PAUSED803)return doc;
 const d=doc&&typeof doc==='object'?{...doc}:{status:'waiting',plans:{},changes:{}};
 delete d.autoNews729;delete d.commentEvidence551;delete d.reportError;
 return {...d,editorialPaused803:true,reports:[],reportStorage:'paused'};
}
