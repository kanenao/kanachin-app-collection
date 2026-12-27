'use strict';
// Usage from the repository root: node rankings/build-nico-recorder.cjs <staging directory beneath the unmodified v0.4.7 server>
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const out=path.resolve(process.argv[2]),version='0.5.234';
const original=fs.readFileSync('live-ranking-updates/v0.5.232.json');
assert.equal(crypto.createHash('sha256').update(original).digest('hex'),'a5b1c4c69fe50c653ed79c0d344a8101ec23a387b7487086b18feb5c75b2fc54');
const {files}=JSON.parse(original);
for(const file in files)files[file]=files[file].replaceAll('0.5.232',version);
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const embed=name=>'(()=>{const module={exports:{}};\n'+read(name)+'\nreturn module.exports;})()';
const guard="if(require.main===module&&process.argv[2]==='--nico-private-console'&&process.send){\n"+
 'const recorder='+embed('nico-recorder.cjs')+';\nconst comments='+embed('nico-program-comments-497.cjs')+';\n'+
 'recorder.runConsole(process.argv[3],comments,'+JSON.stringify(read('nico-recorder.html'))+');\nreturn;\n}\n';
const marker="schedule('nico-program-archive',()=>require('./image-relay.cjs').archive446.run(),120000);";
let source=files['image-relay.cjs'];
assert.equal(source.split(marker).length,2);
source=source.replace(marker,()=>marker+"if(process.env.RANKING_OFFLINE_TEST!=='1'&&process.env.NICO_ARCHIVE_CONSOLE!=='0')schedule('nico-private-console',()=>require('./image-relay.cjs').startNicoConsole(),30000);");
const start=source.indexOf('module.exports.nicoComments497=(()=>{');
const end=source.indexOf('return module.exports.createNicoComments497(',start);
assert(start>0&&end>start);
source=source.slice(0,start)+'module.exports.nicoComments497=(()=>{const module={exports:{}};\n'+read('nico-program-comments-497.cjs')+'\n'+source.slice(end);
files['image-relay.cjs']="'use strict';\n"+guard+source+"\n"+"// A private, loopback-only child. No capture or setting endpoints on the ranking server.\nlet nicoConsoleChild;\nmodule.exports.startNicoConsole=function(){\n if(!nicoConsoleChild&&process.env.RANKING_OFFLINE_TEST!=='1'&&process.env.NICO_ARCHIVE_CONSOLE!=='0'){\n  const dir=p0.resolve(process.env.RANKING_DATA_DIR||p0.join(root0,'data'));\n  const env={};\n  for(const key of Object.keys(process.env))if(/^(?:path|pathext|systemroot|windir|temp|tmp|tmpdir|userprofile|home|appdata|localappdata|lang|programfiles|programfiles\\(x86\\)|systemdrive|comspec)$/i.test(key))env[key]=process.env[key];\n  const proc=require('node:child_process').fork(__filename,['--nico-private-console',dir],{env,execArgv:[],windowsHide:true,stdio:['ignore','ignore','ignore','ipc']});\n  nicoConsoleChild=proc;\n  const reset=()=>{if(nicoConsoleChild===proc)nicoConsoleChild=null;};\n  proc.once('error',reset);proc.once('exit',reset);proc.unref();proc.channel?.unref();\n }\n return 30000;\n};\n";
fs.mkdirSync(out,{recursive:true});
for(const [file,code] of Object.entries(files)){
 assert(Buffer.byteLength(code)<=512*1024,file);
 fs.writeFileSync(path.join(out,file),code);
}
