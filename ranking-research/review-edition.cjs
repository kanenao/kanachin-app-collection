'use strict';
const fs=require('node:fs');
const {createLocalSummarizer}=require('./local-ai-summary.cjs');
const {buildReviewEdition}=require('./live-review-edition.cjs');
async function run(argv=process.argv.slice(2),out=process.stdout,err=process.stderr){
 try{
  if(argv.length!==4)throw Error('usage: review-edition.cjs input.json model platform channelId');
  const [file,model,platform,channelId]=argv,fd=fs.openSync(file,'r');let raw;
  try{const st=fs.fstatSync(fd);if(!st.isFile()||st.size>4*1024*1024)throw Error('invalid file size');raw=fs.readFileSync(fd);if(raw.length>4*1024*1024)throw Error('file size');}finally{fs.closeSync(fd);}
  const x=JSON.parse(raw.toString('utf8'));if(x.schema!==1)throw Error('invalid schema');
  const worker=createLocalSummarizer({model});
  const edition=await buildReviewEdition({observations:x.observations,transcripts:x.transcripts,selection:{platform,channelId}},{analyze:worker.analyze});
  out.write(JSON.stringify(edition,null,2)+'\n');return 0;
 }catch{err.write('Review edition failed: invalid input or local configuration.\n');return 1;}
}
if(require.main===module)run().then(code=>{process.exitCode=code;});
module.exports={run};
