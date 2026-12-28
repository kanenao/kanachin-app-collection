// Reproducible formal release candidate from the exact validated v0.5.249 bundle.
// Usage: node tools/build-home-1.0.0.cjs [source] [destination] [--check]
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const args=process.argv.slice(2).filter(x=>x!=='--check'),check=process.argv.includes('--check');
const source=args[0]||path.resolve(__dirname,'../live-ranking-updates/v0.5.249.json');
const dest=args[1]||path.resolve(__dirname,'../live-ranking-updates/v1.0.0.json');
const digest=x=>crypto.createHash('sha256').update(x).digest('hex');
const raw=fs.readFileSync(source);
assert.equal(digest(raw),'ea518741a7c9383485249781f554e0bf89e8269f7df34b52fe887bdc060c214e','base bundle SHA changed');
const base=JSON.parse(raw),next={...base,version:'1.0.0',files:{...base.files}};
assert.equal(base.schema,1);assert.equal(base.version,'0.5.249');
const old=base.files['server.cjs'];assert.equal((old.match(/hybrid-v0\.5\.249/g)||[]).length,2);
function exact(s,from,to){assert.equal(s.split(from).length,2,'unexpected version anchor: '+from);return s.replace(from,to);}
let server=old.replaceAll('hybrid-v0.5.249','hybrid-v1.0.0');
server=exact(server,".replaceAll('0.4.7','0.5.240')",".replaceAll('0.4.7','1.0.0')");
server=exact(server,"{schema:1,version:'0.5.240',checkedAt:current.at","{schema:1,version:'1.0.0',checkedAt:current.at");
next.files['server.cjs']=server;
next.files['dashboard.html']=exact(base.files['dashboard.html'],'<title>LIVE Ranking Server 0.5.240</title>','<title>LIVE Ranking Server 1.0.0</title>');
assert.equal(Object.keys(next.files).length,12);
for(const [name,content] of Object.entries(next.files)){
 assert.ok(typeof content==='string'&&content.length&&Buffer.byteLength(content)<=512*1024,name+' exceeds updater limit');
 if(!['server.cjs','dashboard.html'].includes(name))assert.equal(content,base.files[name]);
}
const output=Buffer.from(JSON.stringify(next)+'\n');assert.ok(output.length<=2*1024*1024);
if(check||fs.existsSync(dest)){assert.deepEqual(fs.readFileSync(dest),output,'candidate is not reproducible');}
else fs.writeFileSync(dest,output,{flag:'wx'});
console.log(JSON.stringify({version:next.version,sha256:digest(output),bytes:output.length,baseSha256:digest(raw),files:Object.keys(next.files).length}));
