// Review-only helper. Applies to the exact v1.4.11-derived server wrapper before
// module._compile; it does not touch the running server, DB, manifest or flags.
const WRAPPER="async function directUpdate(kind){if(kind==='niconico')return updateDirectNico();const before=publicRows.kick?.at;const delay=await legacyKickUpdate152(kind);return publicRows.kick?.at&&publicRows.kick.at!==before&&publicRows.kick.source==='Kick公式API'&&Number(delay)<=120000?15000:delay;}";
const READER="const payload=JSON.parse(await reader(target.href,options));if(!Array.isArray(payload.data)";
const replWrapper=`const kickTimeoutContext938=new (require('node:async_hooks').AsyncLocalStorage)();
let kickTimeoutStreak938=0;
async function directUpdate(kind){
 if(kind==='niconico')return updateDirectNico();
 const before=publicRows.kick?.at,attempt={timeout:false,other:false};
 const delay=await kickTimeoutContext938.run(attempt,()=>legacyKickUpdate152(kind));
 const after=publicRows.kick?.at,official=!!after&&after!==before&&publicRows.kick.source==='Kick公式API';
 if(official){kickTimeoutStreak938=0;return Number(delay)<=120000?15000:delay;}
 // Only a timeout from this exact official v2 listing call, with the original
 // legacy catch's exact error and 5-minute delay, can shorten the wait. Never
 // alter any other response, restriction, Retry-After, fallback or new row.
 if(after!==before||delay!==300000||!attempt.timeout||attempt.other||errors.kick!=='The operation was aborted due to timeout')return delay;
 kickTimeoutStreak938=Math.min(4,kickTimeoutStreak938+1);
 return [30000,60000,120000,300000][kickTimeoutStreak938-1];
}`;
const replReader=`let raw938;
  try{raw938=await reader(target.href,options);}catch(e){
   const attempt=kickTimeoutContext938.getStore();
   if(attempt){
    // No HTTP response/status or Retry-After exception can shorten its wait.
    const pure=e?.name==='TimeoutError'&&e?.message==='The operation was aborted due to timeout'&&e.status==null&&e.statusCode==null&&e.response==null&&e.retryAfter==null&&e.headers==null;
    if(pure)attempt.timeout=true;else attempt.other=true;
   }
   throw e;
  }
  const payload=JSON.parse(raw938);if(!Array.isArray(payload.data)`;
function once(s,from,to){if(s.split(from).length!==2)throw Error('exact timeout retry anchor mismatch');return s.replace(from,()=>to);}
export function patchCompiledKick938(source){return once(once(source,WRAPPER,replWrapper),READER,replReader);}
export function patchHomeWrapper938(source){
 if(!source.includes("publicRows.kick.source==='Kick公式API'&&Number(delay)<=120000?15000:delay;")||!source.includes(READER))throw Error('unexpected base wrapper');
 const compile='module._compile(source0,__filename);';
 const runtime='source0=(()=>{'+once.toString()+'\nconst WRAPPER='+JSON.stringify(WRAPPER)+',READER='+JSON.stringify(READER)+',replWrapper='+JSON.stringify(replWrapper)+',replReader='+JSON.stringify(replReader)+';\n'+patchCompiledKick938.toString()+'\nreturn patchCompiledKick938(source0);})();';
 return once(source,compile,runtime+compile);
}
