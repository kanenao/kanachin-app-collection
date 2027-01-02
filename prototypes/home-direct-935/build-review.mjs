// Review-only new bundle from exact stable source. Writes a chosen scratch
// directory, never production manifest or published update files.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
const root=resolve(process.argv[2]||'.fixture-direct-935');
const orig=readFileSync(process.env.HOME_1411_BUNDLE||'live-ranking-updates/v1.4.11.json');
if(createHash('sha256').update(orig).digest('hex')!=='0c68fab479872d9efea0604bd47123faf0ecfeeb72d80e566ae253df14563377')throw Error('exact stable input mismatch');
const bundle=JSON.parse(orig),built=await build({entryPoints:['rankings/tv-shared-chat-direct-runtime-935.mjs'],bundle:true,platform:'node',format:'cjs',target:'node24',write:false,minify:true});
const source=built.outputFiles[0].text;
const hook=`
const tvDirectModule935=(()=>{const module={exports:{}},exports=module.exports;\n${source}\nreturn module.exports;})();
let directHttp935=null;
module.exports.homeTvDirectHttp935=function(req,res,readRaw,port){
 if(!directHttp935)directHttp935=tvDirectModule935.makeDirectRuntime935({readRaw,port,committed:committedWriter921});
 return directHttp935(req,res);
};
const activeGiftPrior935=module.exports.activeGiftSource193;
module.exports.activeGiftSource193=function(src){
 const out=activeGiftPrior935(src),anchor="if(p==='/api/internal/tv-shared-chat-v1')";
 if(out.split(anchor).length!==2)throw Error('direct-chat routing anchor changed');
 return out.replace(anchor,"if(p.startsWith('/api/tv-shared-direct-v1/')){void require('./live-stats.cjs').homeTvDirectHttp935(req,res,()=>({niconico:publicRows.niconico,kick:publicRows.kick,errors:{niconico:errors.niconico,kick:errors.kick}}),PORT);return;}"+anchor);
};
`;
// New version is only a review artifact, not a stable manifest. Exact
// occurrence counts protect version labels and the committed-writer protocol.
for(const [file,count] of [['server.cjs',4],['dashboard.html',1],['live-stats.cjs',1]]){
 if(bundle.files[file].split('1.4.11').length!==count+1)throw Error('unexpected version anchor '+file);
 bundle.files[file]=bundle.files[file].replaceAll('1.4.11','1.4.12');
}
bundle.version='1.4.12';bundle.files['live-stats.cjs']+='\n'+hook;
// Never publish or install this candidate on the owner PC automatically.
mkdirSync(root,{recursive:true});const out=resolve(root,'home-v1.4.12-direct-935-review.json');writeFileSync(out,JSON.stringify(bundle));console.log('REVIEW ONLY',createHash('sha256').update(readFileSync(out)).digest('hex'));
