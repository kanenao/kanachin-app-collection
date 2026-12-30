param(
 [Parameter(Mandatory=$true)][string]$Root,
 [Parameter(Mandatory=$true)][string]$ReviewFolder,
 [Parameter(Mandatory=$true)][string]$FixtureToken,
 [string]$NodePath,
 [string]$ReviewFingerprint,
 [string]$BootstrapFingerprint,
 [switch]$Snapshot
)
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
if($env:RANKING_PROTECTED_MIGRATION_FIXTURE -ne '1' -or $FixtureToken -notmatch '^[a-f0-9]{32}$'){throw 'offline protected fixture only'}
if($env:OS -ne 'Windows_NT'){throw 'Windows only'}
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using Microsoft.Win32.SafeHandles;
using System.IO;
using System.Text;
using System.ComponentModel;
public static class ProtectedFixtureHandle {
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
 foreach($p in $chain){$h=[ProtectedFixtureHandle]::Open($p,$true);$handles.Add($h);$null=Test-Acl $p ($p -eq $full)}
 return $full
}
function Read-Protected([string]$Path,[int]$Max){
 $h=[ProtectedFixtureHandle]::Open($Path,$false);$handles.Add($h);$null=Test-Acl $Path $true
 $i=[ProtectedFixtureHandle]::Describe($h)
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
try{
 $rootPath=Lock-Tree $Root;$reviewPath=Lock-Tree $ReviewFolder
 $rootHandle=[ProtectedFixtureHandle]::Open($rootPath,$true);$handles.Add($rootHandle)
 $rootId=[ProtectedFixtureHandle]::Identity($rootHandle);$owner=Test-Acl $rootPath $true
 $marker=([Text.Encoding]::UTF8.GetString((Read-Protected (Join-Path $rootPath 'offline-protected-fixture.json') 4096)))|ConvertFrom-Json
 if($marker.token -cne $FixtureToken){throw 'fixture identity mismatch'}
 $updates=Lock-Tree (Join-Path $rootPath '.updates')
 $observed=[ordered]@{rootIdentity=$rootId;ownerSid=$owner}
 foreach($n in @('supervisor.cjs','updater.cjs','start.cmd','autostart-fixture.json')){$observed[$n]=Digest (Read-Protected (Join-Path $rootPath $n) 262144)}
 $active=Read-Protected (Join-Path $updates 'active.json') 4096
 $selected=([Text.Encoding]::UTF8.GetString($active))|ConvertFrom-Json
 if($selected.version -notmatch '^\d{1,4}\.\d{1,4}\.\d{1,4}$'){throw 'invalid active selection'}
 $observed.activeVersion=[string]$selected.version;$observed.activeSha256=Digest $active
 if($Snapshot){$observed|ConvertTo-Json -Compress;return}
 $record=[ordered]@{observed=$observed;reviewFingerprint=$ReviewFingerprint;bootstrapFingerprint=$BootstrapFingerprint}
 foreach($n in @('input-review.json','bootstrap-scope.json','review-public.pem','bootstrap-public.pem','release-manifest.json')){
  $record[$n]=[Text.Encoding]::UTF8.GetString((Read-Protected (Join-Path $reviewPath $n) 262144))
 }
 $record.package=[ordered]@{coreSha256=Digest (Read-Protected (Join-Path $reviewPath 'core-bundle.fixture') 2097152);boardSha256=Digest (Read-Protected (Join-Path $reviewPath 'board-module.fixture') 262144);candidateSupervisorSha256=Digest (Read-Protected (Join-Path $reviewPath 'candidate-supervisor.fixture') 262144)}
 if([string]::IsNullOrWhiteSpace($NodePath)){throw 'explicit trusted fixture node required'}
 # Test executable comes from the hosted CI runner. Actual workstation Node trust
 # and protected verifier distribution are separate production prerequisites.
 $node=[IO.Path]::GetFullPath($NodePath);if(-not (Test-Path -LiteralPath $node -PathType Leaf)){throw 'fixture Node unavailable'}
 $out=$record|ConvertTo-Json -Depth 8 -Compress| & $node (Join-Path $PSScriptRoot 'verify-scope.cjs')
 if($LASTEXITCODE -ne 0 -or ($out -join '') -cne 'SCOPE_OK'){throw 'signed scope rejected'}
 Write-Output 'PROTECTED_DRY_RUN_PASS'
}catch{
 $msg=$_.Exception.Message
 $safe=@('untrusted owner','untrusted writable ACL','untrusted ancestor ACL','unsafe protected file size or links','unsafe protected fixture','local volume required','fixture identity mismatch','invalid active selection','signed scope rejected','explicit trusted fixture node required','fixture Node unavailable','short protected read','protected file grew','protected handle unavailable','canonical handle path mismatch','canonical handle path unavailable','reparse or wrong file type')
 if($safe -notcontains $msg){$msg='protected verification rejected'}
 Write-Error -Message $msg -ErrorAction Continue
 exit 1
}finally{foreach($s in $streams){$s.Dispose()};foreach($h in $handles){$h.Dispose()}}
