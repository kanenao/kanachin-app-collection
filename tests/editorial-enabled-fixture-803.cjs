// Only isolated development fixtures may simulate resuming the dormant UI. Production stays paused.
module.exports=function editorialEnabledFixture803(raw){
 const html=String(raw),gate=html.match(/const EDITORIAL_PAUSED803=true([,;])/);
 if(!gate||!html.includes('data-editorial-paused803="true"'))throw Error('expected production editorial hold');
 return html.replace(gate[0],'const EDITORIAL_PAUSED803=false'+gate[1]).replace(' data-editorial-paused803="true"','').replace(/(<button data-metric="(?:aiArticle|aiNews|aiPaper)"(?: aria-pressed="false")?) hidden>/g,'$1>').replace('id="editorialNewsSide803" hidden aria-hidden="true"','id="editorialNewsSide803"');
};
