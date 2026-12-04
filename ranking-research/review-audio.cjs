'use strict';
const fs=require('node:fs');
const {createWhisperReader,analyzeAudioEdition}=require('./audio-edition.cjs');
const {createLocalSummarizer}=require('./local-ai-summary.cjs');
async function run(argv=process.argv.slice(2)){
 try{
  if(argv.length!==4)throw Error('usage');
  const [file,python,whisperModel,ollamaModel]=argv,fd=fs.openSync(file,'r');let raw;
  try{const st=fs.fstatSync(fd);if(!st.isFile()||st.size>4*1024*1024)throw Error('size');raw=fs.readFileSync(fd);if(raw.length>4*1024*1024)throw Error('size');}finally{fs.closeSync(fd);}
  const x=JSON.parse(raw.toString('utf8'));if(x.schema!==1)throw Error('schema');
  const reader=createWhisperReader({python,modelDirectory:whisperModel}),worker=createLocalSummarizer({model:ollamaModel});
  const edition=await analyzeAudioEdition(x,{transcribe:reader,analyze:worker.analyze});
  process.stdout.write(JSON.stringify(edition,null,2)+'\n');return 0;
 }catch{process.stderr.write('Audio edition failed: check trusted input and local models.\n');return 1;}
}
if(require.main===module)run().then(code=>{process.exitCode=code;});
module.exports={run};
