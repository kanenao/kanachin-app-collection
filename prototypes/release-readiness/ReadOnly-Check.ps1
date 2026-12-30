param(
 [Parameter(Mandatory=$true)][string]$Root,
 [Parameter(Mandatory=$true)][string]$ReviewFolder,
 [Parameter(Mandatory=$true)][string]$NodePath,
 [Parameter(Mandatory=$true)][string]$NodeSha256,
 [Parameter(Mandatory=$true)][string]$VerifierSha256,
 [Parameter(Mandatory=$true)][string]$ReviewFingerprint,
 [Parameter(Mandatory=$true)][string]$BootstrapFingerprint,
 [Parameter(Mandatory=$true)][string]$CoreFingerprint,
 [Parameter(Mandatory=$true)][string]$BoardFingerprint
)
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
if($env:OS -ne 'Windows_NT'){throw 'Windows only'}
foreach($pin in @($NodeSha256,$VerifierSha256,$ReviewFingerprint,$BootstrapFingerprint,$CoreFingerprint,$BoardFingerprint)){if($pin -cnotmatch '^[a-f0-9]{64}$'){throw 'approved independent digest required'}}
# The operator must obtain this script itself via an independently verified,
# protected distribution. This is read-only even after successful verification.
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using Microsoft.Win32.SafeHandles;
using System.IO;
using System.Text;
using System.ComponentModel;
public static class ReadinessHandle {
 [StructLayout(LayoutKind.Sequential)] public struct Info {
  public uint Attributes; public uint CreationLow,CreationHigh,AccessLow,AccessHigh,WriteLow,WriteHigh;
  public uint Volume,SizeHigh,SizeLow,Links,IndexHigh,IndexLow;
 }
 [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern SafeFileHandle CreateFile(string name,uint access,uint share,IntPtr security,uint creation,uint flags,IntPtr template);
 [DllImport("kernel32.dll",SetLastError=true)] static extern bool GetFileInformationByHandle(SafeFileHandle handle,out Info result);
 [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern uint GetFinalPathNameByHandle(SafeFileHandle handle,StringBuilder result,uint size,uint flags);
 public static SafeFileHandle Open(string name,bool directory) {
  // OPEN_EXISTING, OPEN_REPARSE_POINT; directory handle denies deletion.
  var h=CreateFile(name,directory?0x80:0x80000000,directory?3u:1u,IntPtr.Zero,3,0x00200000|(directory?0x02000000u:0u),IntPtr.Zero);
  if(h.IsInvalid){h.Dispose();throw new IOException("protected handle unavailable");}
  try { var i=Describe(h); if((i.Attributes&0x400)!=0 || ((i.Attributes&0x10)!=0)!=directory)throw new IOException("reparse or wrong file type");
   var s=new StringBuilder(32768);uint n=GetFinalPathNameByHandle(h,s,(uint)s.Capacity,0);if(n==0||n>=s.Capacity)throw new IOException("canonical handle path unavailable");
   string actual=s.ToString();if(actual.StartsWith(@"\\?\"))actual=actual.Substring(4);
   if(!String.Equals(Path.GetFullPath(name).TrimEnd('\\'),actual.TrimEnd('\\'),StringComparison.OrdinalIgnoreCase))throw new IOException("canonical handle path mismatch");
   return h;
  }catch{h.Dispose();throw;}
 }
 public static Info Describe(SafeFileHandle h){Info i;if(!GetFileInformationByHandle(h,out i))throw new IOException("file identity unavailable");return i;}
 public static string Identity(SafeFileHandle h){var i=Describe(h);return i.Volume.ToString("x8")+":"+i.IndexHigh.ToString("x8")+i.IndexLow.ToString("x8");}
}
'@
$handles=New-Object 'System.Collections.Generic.List[Microsoft.Win32.SafeHandles.SafeFileHandle]'
$me=[System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value
$trusted=@($me,'S-1-5-18','S-1-5-32-544')
try{$trusted+=([System.Security.Principal.NTAccount]::new('NT SERVICE','TrustedInstaller')).Translate([System.Security.Principal.SecurityIdentifier]).Value}catch{}
function Test-Acl([string]$Path,[bool]$Strict){
 $acl=Get-Acl -LiteralPath $Path
 $owner=$acl.GetOwner([System.Security.Principal.SecurityIdentifier]).Value
 if($trusted -notcontains $owner){throw 'untrusted owner'}
 $mask=[int][System.Security.AccessControl.FileSystemRights]::Delete -bor [int][System.Security.AccessControl.FileSystemRights]::DeleteSubdirectoriesAndFiles -bor [int][System.Security.AccessControl.FileSystemRights]::ChangePermissions -bor [int][System.Security.AccessControl.FileSystemRights]::TakeOwnership
 if($Strict){$mask=$mask -bor [int][System.Security.AccessControl.FileSystemRights]::Write}
 foreach($rule in $acl.GetAccessRules($true,$true,[System.Security.Principal.SecurityIdentifier])){
  if($rule.AccessControlType -eq 'Allow' -and ($rule.PropagationFlags -band [System.Security.AccessControl.PropagationFlags]::InheritOnly) -eq 0 -and ($trusted -notcontains $rule.IdentityReference.Value) -and (([int]$rule.FileSystemRights -band $mask) -ne 0)){if($Strict){throw 'untrusted writable ACL'}else{throw 'untrusted ancestor ACL'}}
 }
 return $owner
}
function Lock-Tree([string]$InputPath){
 $full=[IO.Path]::GetFullPath($InputPath)
 if($full -notmatch '^[A-Za-z]:\\' -or $full.StartsWith('\\')){throw 'local volume required'}
 $chain=@();$cur=[IO.DirectoryInfo]::new($full)
 while($null -ne $cur){$chain=@($cur.FullName)+$chain;$cur=$cur.Parent}
 foreach($p in $chain){$h=[ReadinessHandle]::Open($p,$true);$handles.Add($h);$null=Test-Acl $p ($p -eq $full)}
 return $full
}
function Read-Protected([string]$Path,[int]$Max){
 $h=[ReadinessHandle]::Open($Path,$false);$handles.Add($h);$null=Test-Acl $Path $true
 $i=[ReadinessHandle]::Describe($h)
 if($i.SizeHigh -ne 0 -or $i.SizeLow -lt 1 -or $i.SizeLow -gt $Max -or $i.Links -ne 1){throw 'unsafe protected file size or links'}
 # Leave the protected handle open until verification ends; read through duplicate
 # stream wrapper (owns handle), retained separately in the handle list.
 $stream=[IO.FileStream]::new($h,[IO.FileAccess]::Read)
 $bytes=New-Object byte[] ([int]$i.SizeLow);$offset=0
 while($offset -lt $bytes.Length){$n=$stream.Read($bytes,$offset,$bytes.Length-$offset);if($n -eq 0){throw 'short protected read'};$offset+=$n}
 if($stream.ReadByte() -ne -1){throw 'protected file grew'}
 $script:streams.Add($stream)
 return ,$bytes
}
function Digest([byte[]]$Bytes){$sha=[Security.Cryptography.SHA256]::Create();try{return ([BitConverter]::ToString($sha.ComputeHash($Bytes))).Replace('-','').ToLowerInvariant()}finally{$sha.Dispose()}}
$streams=New-Object 'System.Collections.Generic.List[System.IO.FileStream]'
$phase='protected-inputs'
try{
 $rootPath=Lock-Tree $Root;$reviewPath=Lock-Tree $ReviewFolder
 $rootHandle=[ReadinessHandle]::Open($rootPath,$true);$handles.Add($rootHandle)
 $rootId=[ReadinessHandle]::Identity($rootHandle);$owner=Test-Acl $rootPath $true
 $updates=Lock-Tree (Join-Path $rootPath '.updates')
 $observed=[ordered]@{rootIdentity=$rootId;ownerSid=$owner}
 foreach($pair in @(@('supervisor','supervisor.cjs'),@('updater','updater.cjs'),@('launcher','start.cmd'))){$observed[$pair[0]]=Digest (Read-Protected (Join-Path $rootPath $pair[1]) 262144)}
 $active=Read-Protected (Join-Path $updates 'active.json') 4096
 $selected=([Text.Encoding]::UTF8.GetString($active))|ConvertFrom-Json
 if($selected.version -notmatch '^\d{1,4}\.\d{1,4}\.\d{1,4}$'){throw 'invalid active selection'}
 $observed.active=[string]$selected.version;$observed.activeDigest=Digest $active
 $phase='protected-runtime'
 $node=[IO.Path]::GetFullPath($NodePath);$null=Lock-Tree ([IO.Path]::GetDirectoryName($node))
 $verifier=Join-Path $PSScriptRoot 'verify-readiness.cjs';$null=Lock-Tree $PSScriptRoot
 $observed.nodeDigest=Digest (Read-Protected $node 268435456)
 $observed.verifierDigest=Digest (Read-Protected $verifier 262144)
 if($observed.nodeDigest -cne $NodeSha256 -or $observed.verifierDigest -cne $VerifierSha256){throw 'independently pinned verifier runtime mismatch'}
 $phase='protected-records'
 $record=[ordered]@{observed=$observed;pins=[ordered]@{review=$ReviewFingerprint;bootstrap=$BootstrapFingerprint;core=$CoreFingerprint;board=$BoardFingerprint};keys=[ordered]@{};documents=[ordered]@{};packageHashes=[ordered]@{}}
 foreach($n in @('review','bootstrap','core','board')){$record['keys'][$n]=[Text.Encoding]::UTF8.GetString((Read-Protected (Join-Path $reviewPath ($n+'-public.pem')) 4096))}
 foreach($n in @('review','bootstrap','release')){$record['documents'][$n]=[Text.Encoding]::UTF8.GetString((Read-Protected (Join-Path $reviewPath ($n+'.json')) 262144))}
 foreach($pair in @(@('packageDigest','installer-package.bin'),@('coreDigest','core-bundle.json'),@('boardDigest','board-module.cjs'),@('adapterDigest','public-async-adapter.cjs'),@('legacyDigest','public-legacy.cjs'))){$record['packageHashes'][$pair[0]]=Digest (Read-Protected (Join-Path $reviewPath $pair[1]) 33554432)}
 # Prevent inherited Node preload flags from running unrelated code. This process
 # is only an independently pinned hash/signature checker, not a candidate loader.
 $phase='signature-check'
 $oldOptions=$env:NODE_OPTIONS;$oldPath=$env:NODE_PATH
 try{
  Remove-Item Env:NODE_OPTIONS -ErrorAction SilentlyContinue;Remove-Item Env:NODE_PATH -ErrorAction SilentlyContinue
  $phase='verifier-start'
  $out=$record|ConvertTo-Json -Depth 8 -Compress| & $node $verifier
  $phase='verifier-response'
  if($LASTEXITCODE -ne 0){$phase='verifier-exit-'+[string]$LASTEXITCODE;throw 'signed preparation rejected'}
  if(($out -join '') -cne 'READONLY_SCOPE_VERIFIED_NO_STOP_NO_INSTALL'){throw 'signed preparation rejected'}
 }finally{$env:NODE_OPTIONS=$oldOptions;$env:NODE_PATH=$oldPath}
 Write-Output 'READONLY_SCOPE_VERIFIED_NO_STOP_NO_INSTALL'
}catch{
 # No private file hashes, actual paths, process arguments or keys in output.
 Write-Error ('Read-only preparation rejected at '+$phase+'; leave the running server untouched.') -ErrorAction Continue;exit 1
}finally{foreach($s in $streams){$s.Dispose()};foreach($h in $handles){$h.Dispose()}}
