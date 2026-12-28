'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.join(__dirname,'..'),src=process.argv[2]||path.join(root,'live-ranking-updates/v1.0.0.json'),out=process.argv[3]||path.join(root,'live-ranking-updates/v1.1.0.json');
const raw=fs.readFileSync(src),bundle=JSON.parse(raw);assert.equal(bundle.schema,1);assert.equal(bundle.version,'1.0.0');assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),'bb8b878e3ae55243027dc5bb2c1584f3252f8faaab91fb1778c9042da80df9c8');
const source=name=>fs.readFileSync(path.join(__dirname,name),'utf8').replace(/\r\n/g,'\n'),blobHash=v=>crypto.createHash('sha1').update('blob '+Buffer.byteLength(v)+'\0').update(v).digest('hex');
let live=bundle.files['live-stats.cjs'];
function embedded(key,expected,name){const marker=JSON.stringify(key)+':',i=live.indexOf(marker);assert(i>=0,key);const start=i+marker.length,m=live.slice(start).match(/^("(?:[^"\\]|\\.)*")/s);assert(m,key);const old=JSON.parse(m[1]);assert.equal(blobHash(old),expected,key);const value=JSON.stringify(source(name));live=live.slice(0,start)+value+live.slice(start+m[1].length);}
embedded('./gift-usage-338.cjs','2e078d1aec09baa459be743a36c238e1097d528d','gift-usage-338.cjs');
embedded('home-archive.cjs','3d95cc04e041b5932ffac5e276301d67b0acd4f4','home-archive.cjs');
const old=source('listener-gifts-615.cjs'),next=source('listener-gifts-627.cjs'),prefix="new Function('require','module','exports',",suffix=")(require,listenerGiftModule375,listenerGiftModule375.exports);";
const one=(a,b)=>{assert.equal(live.split(a).length,2,a.slice(0,80));live=live.replace(a,b);};
assert.equal(blobHash(old),'25b8638eb02993a82aaed1a2326d42c1e1997348');one(prefix+JSON.stringify(old)+suffix,prefix+JSON.stringify(next)+suffix);
one("const PATHS=new Set(['gift-usage',","const PATHS=new Set(['nico-annual-support','gift-usage',");
const read0=".listenerGifts375().read(u.searchParams.get('platform'),Number(u.searchParams.get('days')||'30'),u.searchParams.get('sort'),undefined,Number(u.searchParams.get('page')||'1'))";
const year="u.searchParams.has('year')?(!u.searchParams.has('days')&&u.searchParams.getAll('year').length===1&&u.searchParams.get('year').length===4&&String(Number(u.searchParams.get('year')))===u.searchParams.get('year')?Number(u.searchParams.get('year')):NaN):null";
one(read0,read0.slice(0,-1)+','+year+')');
bundle.files['live-stats.cjs']=live;bundle.version='1.1.0';for(const name of Object.keys(bundle.files))bundle.files[name]=bundle.files[name].replaceAll('1.0.0','1.1.0');
const content=JSON.stringify(bundle);fs.writeFileSync(out,content);console.log('v'+bundle.version,crypto.createHash('sha256').update(content).digest('hex'));
