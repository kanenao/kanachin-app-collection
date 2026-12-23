'use strict';
// Transparent Windows NTFS compression for closed, dedicated JSON histories.
// No DB format changes, no archive deletion/rewrite, no compression of media.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),{execFile}=require('node:child_process');
const fsp=fs.promises,DAY=86400000,INTERVAL=120000,MIN=65536,MAX=16*1024*1024,WAL_LIMIT=16*1024*1024;
const ARCHIVE_ROOTS=['nico-gift-events-archive-v1','nico-official-gift-events-archive-v1'];
const exactDate=/^\d{4}-\d{2}-\d{2}\.json$/,eventDir=/^[a-z0-9_-]{2,100}$/i,programDir=/^lv\d{5,15}$/;
const finite=n=>Number.isSafeInteger(n)&&n>=0;
function lightLoad323(load,now){return load&&finite(load.at)&&load.at<=now&&now-load.at<=60000&&finite(load.cpu)&&load.cpu<=40&&finite(load.memory)&&load.memory<=80;}
function within323(root,file){const rel=path.relative(root,file);return !!rel&&!rel.startsWith('..'+path.sep)&&rel!=='..'&&!path.isAbsolute(rel);}
function coldFile323(st,name,now){const d=Date.parse(name.slice(0,10)+'T00:00:00+09:00');return exactDate.test(name)&&Number.isFinite(d)&&d<=now-3*DAY&&st.isFile()&&!st.isSymbolicLink()&&st.nlink===1&&st.size>=MIN&&st.size<=MAX&&st.mtimeMs<=now-2*DAY;}
async function safeChild323(root,file,kind){
 try{const stat=await fsp.lstat(file);if(stat.isSymbolicLink()||(kind==='dir'?!stat.isDirectory():!stat.isFile()||stat.nlink!==1))return null;const real=await fsp.realpath(file);return within323(root,real)?{real,stat}:null;}catch{return null;}
}
async function sampleWorth323(file){let handle;try{handle=await fsp.open(file,'r');const buf=Buffer.alloc(MIN),r=await handle.read(buf,0,buf.length,0),sample=buf.subarray(0,r.bytesRead);return sample.length>=MIN&&zlib.deflateRawSync(sample,{level:1}).length<=sample.length*0.8;}catch{return false;}finally{await handle?.close().catch(()=>{});}}
async function* candidates323(root){
 for(const name of ARCHIVE_ROOTS){
  const candidate=await safeChild323(root,path.join(root,name),'dir');if(!candidate)continue;yield {mode:'dir',file:candidate.real};
  let events;try{events=await fsp.opendir(candidate.real);}catch{continue;}
  try{for await(const event of events){yield null;if(!event.isDirectory()||!eventDir.test(event.name))continue;
   const e=await safeChild323(root,path.join(candidate.real,event.name),'dir');if(!e)continue;
   let programs;try{programs=await fsp.opendir(e.real);}catch{continue;}
   try{for await(const program of programs){yield null;if(!program.isDirectory()||!programDir.test(program.name))continue;
    const p=await safeChild323(root,path.join(e.real,program.name),'dir');if(!p)continue;
    // Existing program directories also receive the default for future JSON files.
    yield {mode:'dir',file:p.real};
    let dates;try{dates=await fsp.opendir(p.real);}catch{continue;}
    try{for await(const f of dates){if(f.isFile()&&exactDate.test(f.name))yield {mode:'file',file:path.join(p.real,f.name),name:f.name};else yield null;}}catch{}
   }}catch{}
  }}catch{}
 }
}
// Static PowerShell; paths passed as literal environment values, never interpolated
// into commands. Compact without /S, /F, /EXE, /CompactOs, /I or wildcards.
// Dedicated JSON files must be cold, unchanged and exclusively openable.
// GetCompressedFileSizeW returns the actual allocation, not a gzip estimate.
const WINDOWS_SCRIPT323=String.raw`
$ErrorActionPreference='Stop'
function Report($state,$before=$null,$after=$null,$same=$false) {
 @{state=$state;before=$before;after=$after;hashMatched=$same} | ConvertTo-Json -Compress
}
try {
 [Diagnostics.Process]::GetCurrentProcess().PriorityClass='BelowNormal'
 $target=$env:RANKING_COMPACT_TARGET
 $mode=$env:RANKING_COMPACT_MODE
 if($mode -notin @('dir','file') -or $target -notmatch '^[A-Za-z]:\\' -or $target -match '[*?"]') {Report 'unsupported';exit}
 $drive=[IO.DriveInfo]::new([IO.Path]::GetPathRoot($target))
 if($drive.DriveType -ne 'Fixed' -or $drive.DriveFormat -ne 'NTFS'){Report 'unsupported';exit}
 $item=Get-Item -LiteralPath $target -Force
 if(($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -or ($item.Attributes -band [IO.FileAttributes]::Encrypted) -or ($item.Attributes -band [IO.FileAttributes]::SparseFile)){Report 'skipped';exit}
 if(($mode -eq 'dir') -ne [bool]$item.PSIsContainer){Report 'skipped';exit}
 $already=($item.Attributes -band [IO.FileAttributes]::Compressed) -ne 0
 if($already){Report 'already';exit}
 $before=$null;$after=$null;$hash=$null;$same=$false
 if($mode -eq 'file'){
  $mtime=[DateTimeOffset]::new($item.LastWriteTimeUtc).ToUnixTimeMilliseconds()
  if($item.Length -ne [long]$env:RANKING_COMPACT_SIZE -or $mtime -ne [long]$env:RANKING_COMPACT_MTIME -or $item.Length -lt 65536 -or $item.Length -gt 16777216){Report 'changed';exit}
  try{$stream=[IO.File]::Open($target,[IO.FileMode]::Open,[IO.FileAccess]::Read,[IO.FileShare]::None);$stream.Dispose()}catch{Report 'locked';exit}
  Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class RankingDiskAllocation323 {
 [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)]
 static extern uint GetCompressedFileSizeW(string path,out uint high);
 public static long Bytes(string path) {
  uint high; uint low=GetCompressedFileSizeW(path,out high);
  if(low==UInt32.MaxValue && Marshal.GetLastWin32Error()!=0)return -1;
  return ((long)high<<32)|low;
 }
}
'@
  $before=[RankingDiskAllocation323]::Bytes($target)
  if($before -lt 0){Report 'unverified';exit}
  $hash=(Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash
 }
 $compact=Join-Path $env:SystemRoot 'System32\\compact.exe'
 $quoted='"'+$target+'"'
 $proc=Start-Process -FilePath $compact -ArgumentList @('/C','/Q',$quoted) -NoNewWindow -PassThru
 try{$proc.PriorityClass='BelowNormal'}catch{}
 if(!$proc.WaitForExit(10000)){try{$proc.Kill();$proc.WaitForExit()}catch{};Report 'timeout';exit}
 if($proc.ExitCode -ne 0){Report 'unsupported';exit}
 $afterItem=Get-Item -LiteralPath $target -Force
 if(!(($afterItem.Attributes -band [IO.FileAttributes]::Compressed) -ne 0)){Report 'unverified';exit}
 if($mode -eq 'file'){
  $after=[RankingDiskAllocation323]::Bytes($target)
  $same=$afterItem.Length -eq [long]$env:RANKING_COMPACT_SIZE -and (Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash -eq $hash
  if(!$same -or $after -lt 0){Report 'unverified';exit}
  Report 'compressed' $before $after $same
 }else{Report 'directory-marked'}
}catch{Report 'skipped'}
`;
function windowsCompact323(file,mode,stat){
 const systemRoot=process.env.SystemRoot||process.env.WINDIR;
 if(typeof systemRoot!=='string'||! /^[a-z]:\\[^*?"]+$/i.test(systemRoot))return Promise.resolve({state:'unsupported'});
 const exe=path.win32.join(systemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
 const args=['-NoProfile','-NonInteractive','-Command',WINDOWS_SCRIPT323];
 const env={...process.env,RANKING_COMPACT_TARGET:file,RANKING_COMPACT_MODE:mode,RANKING_COMPACT_SIZE:String(stat.size),RANKING_COMPACT_MTIME:String(Math.trunc(stat.mtimeMs))};
 return new Promise(resolve=>execFile(exe,args,{env,windowsHide:true,timeout:20000,maxBuffer:65536},(error,stdout)=>{
  if(error)return resolve({state:'unsupported'});
  try{const lines=String(stdout).trim().split(/\r?\n/);const result=JSON.parse(lines.at(-1));resolve(result&&typeof result.state==='string'?result:{state:'unverified'});}catch{resolve({state:'unverified'});}
 }));
}
function logicalSize323(dir,name){try{const s=fs.lstatSync(path.join(dir,name));return s.isFile()&&!s.isSymbolicLink()?s.size:null;}catch{return null;}}
function createDiskCompression323(dir,{platform=process.platform,runner=windowsCompact323,clock=Date.now,enabled=process.env.RANKING_ARCHIVE_COMPRESSION!=='0'}={}){
 let root=null,scan=null,last=0,busy=false,closed=false,retryAt=0;
 const state={status:!enabled?'disabled':platform==='win32'?'waiting-load':'unsupported-platform',checkedAt:null,filesCompressed:0,directoriesMarked:0,filesChecked:0,bytesSaved:0,lastBefore:null,lastAfter:null,dbCompression:'active-db-not-changed',walLimitBytes:WAL_LIMIT};
 async function tick(load,now=clock()){
  if(!enabled||platform!=='win32'||closed||busy||now<retryAt||now-last<INTERVAL)return;
  if(!lightLoad323(load,now)){state.status='waiting-load';return;}
  last=now;busy=true;state.status='scanning';
  try{
   root=root||await fsp.realpath(dir);scan=scan||candidates323(root);
   // Limit both directory traversal and compression per tick. Never scan an entire tree.
   for(let i=0;i<60;i++){
    const next=await scan.next();if(next.done){scan=null;retryAt=now+DAY;state.status='scan-complete';break;}
    const candidate=next.value;if(!candidate)continue;
    const safe=await safeChild323(root,candidate.file,candidate.mode);if(!safe)continue;
    if(candidate.mode==='file'){if(!coldFile323(safe.stat,candidate.name,now)||!await sampleWorth323(safe.real))continue;state.filesChecked++;}
    const r=await runner(safe.real,candidate.mode,safe.stat);
    // Do not report measured savings when the operation or hash check failed.
    const status=['compressed','directory-marked','already','unsupported','skipped','changed','locked','timeout','unverified'].includes(r?.state)?r.state:'unverified';
    state.status=status;
    if(status==='directory-marked'&&candidate.mode==='dir')state.directoriesMarked++;
    if(status==='compressed'&&candidate.mode==='file'&&r.hashMatched===true&&finite(r.before)&&finite(r.after)&&r.after<=r.before){
     state.filesCompressed++;state.bytesSaved+=r.before-r.after;state.lastBefore=r.before;state.lastAfter=r.after;
    }else if(status==='compressed'){state.status='unverified';}
    if(status==='unsupported'){retryAt=now+DAY;}
    break;
   }
  }catch{state.status='skipped';}finally{state.checkedAt=now;busy=false;}
 }
 function health(){return {...state,dbBytes:logicalSize323(dir,'ranking-public-archive-v1.sqlite'),walBytes:logicalSize323(dir,'ranking-public-archive-v1.sqlite-wal'),scope:'専用ギフト履歴JSONのみ・起動後の実測'};}
 function close(){closed=true;const current=scan;scan=null;if(current?.return)void current.return().catch(()=>{});}
 return {tick,health,close};
}
module.exports={createDiskCompression323,lightLoad323,coldFile323,sampleWorth323,candidates323,WAL_LIMIT};
