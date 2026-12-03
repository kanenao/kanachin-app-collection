'use strict';
// Export only public aggregate counts. Run locally against a trusted archive.
const fs=require('node:fs');
const {buildFollowerBoard}=require('./follower-board.cjs');
function run(argv=process.argv.slice(2),out=process.stdout,err=process.stderr){
 try{
  if(argv.length!==1)throw Error('usage: export-follower-board.cjs archive.json');
  const fd=fs.openSync(argv[0],'r');let raw;
  try{const stat=fs.fstatSync(fd);if(!stat.isFile()||stat.size>128*1024*1024)throw Error('archive size');raw=fs.readFileSync(fd);if(raw.length>128*1024*1024)throw Error('archive size');}finally{fs.closeSync(fd);}
  out.write(JSON.stringify(buildFollowerBoard(JSON.parse(raw.toString('utf8'))),null,2)+'\n');return 0;
 }catch(e){err.write('Follower export failed: '+String(e.message).slice(0,180)+'\n');return 1;}
}
if(require.main===module)process.exitCode=run();
module.exports={run};
