import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import zlib from 'node:zlib';
import {buildSharedWorker902} from './home-web-905.mjs';
import {COPYRIGHT_FOOTER916} from '../rankings/site-copyright-916.mjs';
const root=path.resolve(import.meta.dirname,'..'),updates=path.join(root,'live-ranking-updates'),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const VERSION='1.4.7',BASE_VERSION='1.4.6',BASE_HASH='e292f47bfe812993194908fa1e182345cc6f50d325c874c4219659410360dd06',BASE_ADDON_HASH='fb23b8425fff51d519ae55e4c9dca273e7f93b68c4cd28c88d4623a522c9a5ad',BASE_ADDON_NAME='home-v23-911-fb23b8425fff51d5.br';
const replace=(s,from,to)=>{if(s.split(from).length!==2)throw Error('missing or ambiguous anchor '+from.slice(0,100));return s.replace(from,()=>to);};
export function adaptHomeWeb147(source){
 const dest="...(/^(?:iframe|frame|embed|object)$/.test(request.headers.get('sec-fetch-dest')||'')?{'sec-fetch-dest':request.headers.get('sec-fetch-dest')}: {})";
 source=replace(source,"headers:{accept:request.headers.get('accept')||'*/*'}","headers:{accept:request.headers.get('accept')||'*/*',"+dest+"}");
 return replace(source,"headers:{accept:req.headers.accept||'*/*'}","headers:{accept:req.headers.accept||'*/*',...(/^(?:iframe|frame|embed|object)$/.test(String(req.headers['sec-fetch-dest']||''))?{'sec-fetch-dest':String(req.headers['sec-fetch-dest'])}: {})}");
}
export function patchClassicCopyright147(template){
 // dashboard.html is a patch fragment, not a standalone active HTML page.
 // details.cjs transplants its first inline script into the legacy dashboard.
 const code="\n;(()=>{function add(){if(window.self!==window.top||new URLSearchParams(location.search).get('embed')==='1'||document.getElementById('kanachinCopyright916')||document.getElementById('rankingCopyright915'))return;document.body.insertAdjacentHTML('beforeend',"+JSON.stringify(COPYRIGHT_FOOTER916)+");}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',add,{once:true});else add();})();\n";
 const start=template.indexOf('<script>'),end=template.indexOf('</script>',start);
 if(start<0||end<0||template.includes('kanachinCopyright916'))throw Error('classic script anchor');
 return template.slice(0,end)+code+template.slice(end);
}
export async function buildHomeWeb147({base=root,out=path.join(base,'live-ranking-updates')}={}){
 const src=path.join(base,'live-ranking-updates'),raw=fs.readFileSync(path.join(src,'v1.4.6.json'));
 if(hash(raw)!==BASE_HASH)throw Error('base bundle fingerprint');
 const oldAddon=fs.readFileSync(path.join(src,BASE_ADDON_NAME));if(hash(oldAddon)!==BASE_ADDON_HASH)throw Error('base addon fingerprint');
 const addon=JSON.parse(zlib.brotliDecompressSync(oldAddon)),adapter=fs.readFileSync(path.join(base,'tools/home-web-905.mjs'),'utf8');
 if(addon.schema!==1||addon.adapter!==adapter)throw Error('base adapter mismatch');
 const worker=await buildSharedWorker902(base);addon.worker=worker;addon.adapter=adaptHomeWeb147(adapter);
 const data=zlib.brotliCompressSync(Buffer.from(JSON.stringify(addon)),{params:{[zlib.constants.BROTLI_PARAM_QUALITY]:7}});
 const addonHash=hash(data),filename='home-v23-147-'+addonHash.slice(0,16)+'.br';
 if(data.length>2*1024*1024)throw Error('addon limit');
 const b=JSON.parse(raw);if(b.version!==BASE_VERSION)throw Error('base version');b.version=VERSION;
 for(const f of ['server.cjs','dashboard.html'])b.files[f]=b.files[f].replaceAll(BASE_VERSION,VERSION);
 b.files['dashboard.html']=patchClassicCopyright147(b.files['dashboard.html']);
 let relay=b.files['image-relay.cjs'];
 relay=replace(replace(replace(relay,BASE_ADDON_HASH,addonHash),BASE_ADDON_NAME,filename),'home-v23-911-[a-f0-9]{16}','home-v23-147-[a-f0-9]{16}');
 // Only propagate a small fetch-destination allowlist to the already fixed loopback frontend;
 // never pass cookie, authorization or other arbitrary client headers.
 relay=replace(relay,"headers:{accept:String(req.headers.accept||'*/*').slice(0,200)}","headers:{accept:String(req.headers.accept||'*/*').slice(0,200),...(/^(?:iframe|frame|embed|object)$/.test(String(req.headers['sec-fetch-dest']||''))?{'sec-fetch-dest':String(req.headers['sec-fetch-dest'])}: {})}");
 b.files['image-relay.cjs']=relay;
 for(const [f,s] of Object.entries(b.files)){if(Buffer.byteLength(s)>512*1024)throw Error(f+' file cap');if(f.endsWith('.cjs'))new Function('require','module','exports','__dirname','__filename',s);}
 const bundle=Buffer.from(JSON.stringify(b,null,2)+'\n');if(bundle.length>2*1024*1024)throw Error('bundle limit');
 const manifest={schema:1,version:VERSION,filename,sha256:addonHash,bundleSHA256:hash(bundle)};
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,filename),data);fs.writeFileSync(path.join(out,'v1.4.7.json'),bundle);
 fs.writeFileSync(path.join(out,'home-web-147.json'),JSON.stringify(manifest,null,2)+'\n');console.log(VERSION,manifest.bundleSHA256,bundle.length,filename,data.length);
 return {manifest,bundle,data};
}
if(process.argv[1]&&path.resolve(process.argv[1])===path.resolve(import.meta.filename))await buildHomeWeb147();
