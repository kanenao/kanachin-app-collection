'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.join(__dirname,'..'),src=process.argv[2]||path.join(root,'live-ranking-updates/v1.2.0.json'),out=process.argv[3]||path.join(root,'live-ranking-updates/v1.3.0.json');
const raw=fs.readFileSync(src),bundle=JSON.parse(raw);assert.equal(bundle.schema,1);assert.equal(bundle.version,'1.2.0');assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),'a0750ee4afb590cf307ecd0295e3e4832bcc4e1035d397c7d6c6ce2634375a56');
const source=name=>fs.readFileSync(path.join(__dirname,name),'utf8').replace(/\r\n/g,'\n');
const one=(s,a,b)=>{assert.equal(s.split(a).length,2,a.slice(0,80));return s.replace(a,()=>b);};
let live=bundle.files['live-stats.cjs'];
function embedded(key,transform){const marker=JSON.stringify(key)+':',i=live.indexOf(marker);assert(i>=0,key);const start=i+marker.length,m=live.slice(start).match(/^("(?:[^"\\]|\\.)*")/s);assert(m,key);const old=JSON.parse(m[1]),value=JSON.stringify(transform(old));live=live.slice(0,start)+value+live.slice(start+m[1].length);}
embedded('./gift-usage-338.cjs',s=>one(s,'module.exports={annualGiftYear627,','module.exports={withNicoReceipts339,annualGiftYear627,'));
embedded('home-archive.cjs',s=>{s=one(s,"const {createRecovery315}=require('./downtime-recovery.cjs');","const {createAnnualRead130}=require('./home-annual-ranking-130.cjs');\nconst {createRecovery315}=require('./downtime-recovery.cjs');");s=one(s,'const giftUsageCache338=new Map(),giftDetailCache339=new Map();','const annualRead130=createAnnualRead130(dir,clock);const giftUsageCache338=new Map(),giftDetailCache339=new Map();');return one(s,"if(path==='gift-usage'){","if(path==='annual-ranking')return annualRead130.route(u.searchParams);\n  if(path==='gift-usage'){");});
const keys=['annual-support-next.cjs','annual-ad-followers-next.cjs','annual-program-gifts-next.cjs','home-annual-ranking-130.cjs'];const modules=keys.map(n=>JSON.stringify('./'+n)+':'+JSON.stringify(source(n))).join(',')+',';
live=one(live,'const homeArchiveModules308={','const homeArchiveModules308={'+modules);
live=one(live,'module.exports.homeArchiveApi308=homeArchiveApi308;',"module.exports.homeArchiveApi308=homeArchiveApi308;\nmodule.exports.observeAnnualAd130=homeArchiveRequire308('./home-annual-ranking-130.cjs').observeAnnualAd130;");
bundle.files['live-stats.cjs']=live;
bundle.files['details.cjs']=one(bundle.files['details.cjs'],'try{recordAdHistory340(db,row,owner,at,points);}catch{}',"try{recordAdHistory340(db,row,owner,at,points);}catch{}\n try{require('./live-stats.cjs').observeAnnualAd130(db,row,owner,now);}catch{}");
bundle.version='1.3.0';for(const name of Object.keys(bundle.files))bundle.files[name]=bundle.files[name].replaceAll('1.2.0','1.3.0');
assert.equal(Object.keys(bundle.files).length,12);let bytes=0;for(const [name,value] of Object.entries(bundle.files)){const size=Buffer.byteLength(value);assert(size<=512*1024,name+' '+size);bytes+=size;}assert(bytes<=2*1024*1024,bytes);
const content=JSON.stringify(bundle);fs.writeFileSync(out,content);console.log('v'+bundle.version,crypto.createHash('sha256').update(content).digest('hex'),'unpacked',bytes);
