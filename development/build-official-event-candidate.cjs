'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {parseOfficialEventList,mergeOfficialEventList}=require('./official-event-discovery.cjs');
const {mergeCatalog288,eligibleKeys288,mayLink288}=require('./official-event-catalog-bridge.cjs');
const {patchAdvertising289,helper:adHelper}=require('./official-advertising-news.cjs');
function patchSource288(src,helperCode){
 const pairs=[
 ["function eventCatalog142(){","function eventCatalogBase288(){"],
 ["loadAudition143();const now=Date.now();if(now<Date.parse('2026-11-16T00:00:00+09:00')||now>=Date.parse('2026-12-28T00:00:00+09:00'))return 1800000;","if(process.env.RANKING_OFFLINE_TEST!=='1')await refreshDiscovery288();loadAudition143();const now=Date.now();"],
 ["const keys=kohakuAnnualKeys259(auditionKeys145(),now,observeOfficial142.apiEvents);if(!keys.length){observeOfficial142.apiBusy=false;return 1800000;}","const legacy=now<Date.parse('2026-11-16T00:00:00+09:00')?[]:kohakuAnnualKeys259(auditionKeys145(),now,observeOfficial142.apiEvents);const keys=eligibleKeys288(eventCatalog142(),legacy,getDiscovery288(),now);if(!keys.length){observeOfficial142.apiBusy=false;return 60000;}"],
 ["active=valid&&bounded&&start<=now&&now<end&&(!auto||fresh),linked=active||(valid&&auto&&fresh&&!bounded)","active=mayLink288(e)&&valid&&bounded&&start<=now&&now<end&&(!auto||fresh),linked=mayLink288(e)&&(active||(valid&&auto&&fresh&&!bounded))"],
 ["active:valid&&bounded?active:null,periodUnknown:valid&&!bounded","active:!mayLink288(e)?false:valid&&bounded?active:null,periodUnknown:valid&&!bounded"],
 ["for(const [key,meta] of catalog){","for(const [key,meta] of catalog){if(!mayLink288(meta))continue;"]
 ];
 for(const [a,b] of pairs){if(src.split(a).length!==2)throw Error('official discovery source anchor: '+a.slice(0,100));src=src.replace(a,()=>b);}
 return src+'\n'+helperCode+'\n';
}
function getDiscovery288(){
 if(getDiscovery288.loaded)return getDiscovery288.value||null;
 getDiscovery288.loaded=true;
 try{const file=discoveryFile288();if(fs.statSync(file).size>4000000)return null;const data=JSON.parse(fs.readFileSync(file,'utf8'));if(data?.schema===1&&Array.isArray(data.events)&&data.events.length<=2000&&Number.isFinite(data.checkedAt))getDiscovery288.value=data;}catch{}
 return getDiscovery288.value||null;
}
function discoveryFile288(){return path.join(process.env.RANKING_DATA_DIR||path.resolve(__dirname,'../..','data'),'nico-official-discovery-v1.json');}
function eventCatalog142(){return mergeCatalog288(eventCatalogBase288(),getDiscovery288(),Date.now());}
async function refreshDiscovery288(){
 const now=Date.now();if(refreshDiscovery288.busy||now<(refreshDiscovery288.next||0))return;
 refreshDiscovery288.busy=true;refreshDiscovery288.next=now+300000;
 try{
  const response=await fetch('https://site.live.nicovideo.jp/event.html',{redirect:'error',signal:AbortSignal.timeout(15000),headers:{accept:'text/html'}});
  if(!response.ok)throw Error('HTTP '+response.status);
  const reader=response.body.getReader(),chunks=[];let size=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>4000000)throw Error('event list too large');chunks.push(Buffer.from(value));}}finally{await reader.cancel().catch(()=>{});}
  const found=parseOfficialEventList(Buffer.concat(chunks).toString('utf8')),at=Date.now(),events=mergeOfficialEventList(getDiscovery288()?.events,found,at);
  const data={schema:1,checkedAt:at,events},raw=JSON.stringify(data),file=discoveryFile288();if(events.length>2000||Buffer.byteLength(raw)>4000000)throw Error('event state too large');
  fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file+'.tmp',raw);fs.renameSync(file+'.tmp',file);
  getDiscovery288.loaded=true;getDiscovery288.value=data;
 }catch(e){if(/^HTTP (401|403|429)$/.test(e?.message||''))refreshDiscovery288.next=now+900000;homeError191('official-event',e);}
 finally{refreshDiscovery288.busy=false;}
}
const helperCode=[parseOfficialEventList,mergeOfficialEventList,mergeCatalog288,eligibleKeys288,mayLink288,getDiscovery288,discoveryFile288,eventCatalog142,refreshDiscovery288].map(x=>x.toString()).join('\n');
function build(bundle){if(bundle?.version!=='0.5.133'||typeof bundle.files?.['server.cjs']!=='string')throw Error('requires v0.5.133 candidate');const marker='module._compile(source0,__filename);',src=bundle.files['server.cjs'];if(src.split(marker).length!==2)throw Error('bundle compile anchor');const test=bundle.files['test.cjs'],old='a.equal(g.events.length,5);',updated="a.equal(g.events.length,6);a.equal(g.events.find(x=>x.key==='202611-nicoadevent-christmasbanner').metric,'advertising');";if(typeof test!=='string'||test.split(old).length!==2)throw Error('catalog regression test anchor');const details=bundle.files['details.cjs'];if(typeof details!=='string'||details.includes('officialEventSource291'))throw Error('details anchor');const extension='\nmodule.exports.officialEventSource291=function(src){return ('+patchAdvertising289.toString()+')(('+patchSource288.toString()+')(src,'+JSON.stringify(helperCode)+'),'+JSON.stringify(adHelper)+');};\n';return {...bundle,files:{...bundle.files,'test.cjs':test.replace(old,()=>updated),'details.cjs':details+extension,'server.cjs':src.replace(marker,()=>"source0=require('./details.cjs').officialEventSource291(source0);\n"+marker)}};}
module.exports={patchSource288,build};
if(require.main===module){const input=process.argv[2],output=process.argv[3];if(!input||!output||path.resolve(input)===path.resolve(output))throw Error('provide distinct candidate input/output');const b=build(JSON.parse(fs.readFileSync(input,'utf8')));fs.writeFileSync(output,JSON.stringify(b),{flag:'wx'});}
