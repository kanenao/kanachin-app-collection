// Only isolated development fixtures may simulate resuming the dormant UI. Production stays paused.
module.exports=function editorialEnabledFixture803(raw){
 const html=String(raw);if(!html.includes('const EDITORIAL_PAUSED803=true,')||!html.includes('data-editorial-paused803="true"'))throw Error('expected production editorial hold');
 return html.replace('const EDITORIAL_PAUSED803=true,','const EDITORIAL_PAUSED803=false,').replace(' data-editorial-paused803="true"','').replace(/(<button data-metric="(?:aiArticle|aiNews|aiPaper)" aria-pressed="false") hidden>/g,'$1>').replace('id="editorialNewsSide803" hidden aria-hidden="true"','id="editorialNewsSide803"');
};
