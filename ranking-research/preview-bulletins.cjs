'use strict';
// Offline preview: node ranking-research/preview-bulletins.cjs input.json
const fs=require('node:fs');
const {buildBulletinFeed}=require('./live-bulletins.cjs');
function run(argv=process.argv.slice(2),out=process.stdout,err=process.stderr){
 try{
  if(argv.length!==1)throw Error('usage: preview-bulletins.cjs input.json');
  const fd=fs.openSync(argv[0],'r');let raw;
  try{const s=fs.fstatSync(fd);if(!s.isFile()||s.size>2*1024*1024)throw Error('invalid input size');raw=fs.readFileSync(fd);if(raw.length>2*1024*1024)throw Error('input too large');}finally{fs.closeSync(fd);}
  const input=JSON.parse(raw.toString('utf8'));
  if(input.schema!==1)throw Error('invalid input schema');
  // Never accept a user-provided clock or claim publication is authorized.
  const feed=buildBulletinFeed(input.observations);
  out.write(JSON.stringify(feed,null,2)+'\n');return 0;
 }catch(e){err.write('Bulletin preview failed: '+String(e.message).slice(0,200)+'\n');return 1;}
}
if(require.main===module)process.exitCode=run();
module.exports={run};
