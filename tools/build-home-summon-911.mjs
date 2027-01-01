import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import zlib from 'node:zlib';
const root=path.resolve(import.meta.dirname,'..'),updates=path.join(root,'live-ranking-updates'),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const raw=fs.readFileSync(path.join(updates,'v1.4.5.json'));if(hash(raw)!=='bfab13f51dd6231a089d99000726ff9eeba7ca12bc124f217b75fe8a070b1015')throw Error('base fingerprint');
const original=JSON.parse(raw),b=structuredClone(original),version='1.4.6';b.version=version;
const replace=(s,from,to)=>{if(s.split(from).length!==2)throw Error('missing or ambiguous anchor '+from.slice(0,100));return s.replace(from,()=>to);};
for(const file of ['server.cjs','dashboard.html'])b.files[file]=b.files[file].replaceAll('1.4.5',version);
const line=b.files['live-stats.cjs'].match(/const homeArchiveModules308=(\{.*?\});\n/);if(!line)throw Error('module anchor');const modules=JSON.parse(line[1]);
let gift=modules['./gift-usage-338.cjs'];gift=replace(gift,'module.exports={withNicoReceipts339,',fs.readFileSync(path.join(root,'tools/home-summon-911-source.cjs'),'utf8')+'\nmodule.exports={createSummonRead911,readNicoSummon911,summonPeriod911,summonResponse911,withNicoReceipts339,');modules['./gift-usage-338.cjs']=gift;
let home=modules['home-archive.cjs'];
home=replace(home,'const {annualGiftBounds627,','const {createSummonRead911,annualGiftBounds627,');
home=replace(home,'const annualRead130=createAnnualRead130(dir,clock);','const annualRead130=createAnnualRead130(dir,clock);const summonRead911=createSummonRead911(dir,clock);');
home=replace(home,"  if(path==='gift-usage'){","  if(path==='gift-usage'&&u.searchParams.has('summon')){if(p!=='nico'||u.searchParams.get('summon')!=='1'||u.searchParams.getAll('summon').length!==1||u.searchParams.getAll('period').length!==1)return {status:'error',summonSchema:1};return summonRead911(u.searchParams.get('period'));}\n  if(path==='gift-usage'){");modules['home-archive.cjs']=home;
b.files['live-stats.cjs']=replace(b.files['live-stats.cjs'],line[0],'const homeArchiveModules308='+JSON.stringify(modules)+';\n');
const oldHash='9c9b9b900ed10acb02e71b93496fa93f50350bfa376466d484b5af5bb8b40350',oldName='home-v23-905-9c9b9b900ed10acb.br',oldAddon=fs.readFileSync(path.join(updates,oldName));if(hash(oldAddon)!==oldHash)throw Error('base addon fingerprint');
let addon;
if(process.argv[2])addon=fs.readFileSync(process.argv[2]);else{const {buildSharedWorker902}=await import('./home-web-905.mjs');const a=JSON.parse(zlib.brotliDecompressSync(oldAddon));a.worker=await buildSharedWorker902(root);addon=zlib.brotliCompressSync(Buffer.from(JSON.stringify(a)),{params:{[zlib.constants.BROTLI_PARAM_QUALITY]:7}});}
const addonHash=hash(addon),name='home-v23-911-'+addonHash.slice(0,16)+'.br';
if(addon.length>2*1024*1024)throw Error('addon limit');
b.files['image-relay.cjs']=replace(replace(replace(b.files['image-relay.cjs'],oldHash,addonHash),oldName,name),'home-v23-905-[a-f0-9]{16}','home-v23-911-[a-f0-9]{16}');
for(const [f,s] of Object.entries(b.files)){if(Buffer.byteLength(s)>512*1024)throw Error(f+' file cap');if(f.endsWith('.cjs'))new Function('require','module','exports','__dirname','__filename',s);}
const out=Buffer.from(JSON.stringify(b,null,2)+'\n');if(out.length>2*1024*1024)throw Error('bundle limit');fs.writeFileSync(path.join(updates,name),addon);fs.writeFileSync(path.join(updates,'v'+version+'.json'),out);
fs.writeFileSync(path.join(updates,'home-summon-911.json'),JSON.stringify({schema:1,version,filename:name,sha256:addonHash,bundleSHA256:hash(out)},null,2)+'\n');console.log(version,hash(out),out.length,name,addon.length);
