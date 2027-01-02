// Review-only exact original home UI archive. Update only the embedded
// development history fragment, retaining the prior dashboard/worker behavior.
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {brotliDecompressSync,brotliCompressSync,constants} from 'node:zlib';
const require=createRequire(import.meta.url),{render}=require('../../tools/build-development-history.cjs');
const hash=b=>createHash('sha256').update(b).digest('hex'),old='968da9e9f64607920dd76067f07f6501e79f02da75069ac9ff485b79b086973c';
const marker=/<!-- DEVELOPMENT_AUTO_START -->[\s\S]*?<!-- DEVELOPMENT_AUTO_END -->/;
function one(s,re,change){const m=s.match(new RegExp(re.source,'g'));if(!m||m.length!==1)throw Error('unique existing home history anchor');return s.replace(re,change);}
export function patchHistoryAddon935(bytes,log,version){
 if(hash(bytes)!==old||version!=='1.4.12')throw Error('immutable addon input mismatch');
 const d=JSON.parse(brotliDecompressSync(bytes));if(d.schema!==1||typeof d.worker!=='string'||typeof d.adapter!=='string'||!d.assets)throw Error('unknown addon layout');
 const saved=[...d.worker.replace(marker,'').matchAll(/data-development-sha="([a-f0-9]{40})"/g)].map(x=>'<li data-development-sha="'+x[1]+'"></li>').join('');
 const skeleton='<b id="developmentStable397">v0.5.220</b><p id="developmentCoverage401" class="muted" hidden></p><ol><!-- DEVELOPMENT_AUTO_START --><!-- DEVELOPMENT_AUTO_END -->'+saved+'</ol>';
 const expected=render(skeleton,log,version,false);
 if(!expected.includes('130addcede1a5ea600846300471feb93c8b9c893'))throw Error('missing verified history head');
 // esbuild uses a JS template literal for this one embedded HTML page.
 const safe=s=>s.replace(/\\/g,'\\\\').replace(/`/g,'\\`').replace(/\$\{/g,'\\${');
 const fragment=expected.match(marker)?.[0];if(!fragment)throw Error('generated history missing');
 d.worker=one(d.worker,marker,()=>safe(fragment));
 d.worker=one(d.worker,/<b id="developmentStable397">v0\.5\.220<\/b>/,()=>'<b id="developmentStable397">v'+version+'</b>');
 const coverage=expected.match(/<p id="developmentCoverage401"[^>]*>[\s\S]*?<\/p>/)?.[0];if(!coverage)throw Error('generated coverage missing');
 d.worker=one(d.worker,/<p id="developmentCoverage401" class="muted" hidden><\/p>/,()=>safe(coverage));
 const out=brotliCompressSync(Buffer.from(JSON.stringify(d)),{params:{[constants.BROTLI_PARAM_QUALITY]:5}});
 if(out.length>2*1024*1024)throw Error('addon exceeds current loader bound');
 const sha=hash(out),filename='home-v23-1412-'+sha.slice(0,16)+'.br';return {out,sha,filename,savedCount:(saved.match(/data-development-sha/g)||[]).length,rows:(fragment.match(/data-development-sha/g)||[]).length};
}
