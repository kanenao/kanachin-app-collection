param([Parameter(Mandatory=$true)][int]$FixturePid,[Parameter(Mandatory=$true)][int]$ParentPid,
 [Parameter(Mandatory=$true)][string]$Exe,[Parameter(Mandatory=$true)][string]$Writer,[Parameter(Mandatory=$true)][string]$Database,
 [Parameter(Mandatory=$true)][string]$TaskId,[Parameter(Mandatory=$true)][string]$Version,[Parameter(Mandatory=$true)][string]$Token,
 [Parameter(Mandatory=$true)][long]$StartedAfterMs)
$ErrorActionPreference='Stop'
if($env:RANKING_PROTECTED_MIGRATION_FIXTURE -ne '1' -or $TaskId -notmatch '^fixture-[a-f0-9]{16}$' -or $Token -notmatch '^[a-f0-9]{32}$'){throw 'fixture only'}
Add-Type -TypeDefinition @'
using System;using System.Runtime.InteropServices;
public static class FixtureCommandLine {
 [DllImport("shell32.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern IntPtr CommandLineToArgvW(string command,out int argc);
 [DllImport("kernel32.dll")] static extern IntPtr LocalFree(IntPtr p);
 public static string[] Parse(string command){int n;IntPtr p=CommandLineToArgvW(command,out n);if(p==IntPtr.Zero)throw new Exception("command identity unavailable");try{var a=new string[n];for(int i=0;i<n;i++)a[i]=Marshal.PtrToStringUni(Marshal.ReadIntPtr(p,i*IntPtr.Size));return a;}finally{LocalFree(p);}}
}
'@
try{
 $p=Get-CimInstance -ClassName Win32_Process -Filter ("ProcessId = "+$FixturePid)
 if($null -eq $p -or $p.ParentProcessId -ne $ParentPid -or $null -eq $p.ExecutablePath -or $null -eq $p.CommandLine){throw 'process identity mismatch'}
 $owner=Invoke-CimMethod -InputObject $p -MethodName GetOwnerSid
 if($owner.ReturnValue -ne 0 -or $owner.Sid -ne [Security.Principal.WindowsIdentity]::GetCurrent().User.Value){throw 'process owner mismatch'}
 if(-not [String]::Equals([IO.Path]::GetFullPath($p.ExecutablePath),[IO.Path]::GetFullPath($Exe),[StringComparison]::OrdinalIgnoreCase)){throw 'process executable mismatch'}
 $created=([DateTimeOffset]$p.CreationDate).ToUnixTimeMilliseconds()
 if($created -lt ($StartedAfterMs-2000) -or $created -gt [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()){throw 'process start mismatch'}
 $a=[FixtureCommandLine]::Parse($p.CommandLine);$expected=@($Exe,$Writer,$Database,$TaskId,$Version,$Token)
 if($a.Length -ne $expected.Length){throw 'process argument count mismatch'}
 for($i=0;$i -lt $expected.Length;$i++){if($i -lt 3){if(-not [String]::Equals([IO.Path]::GetFullPath($a[$i]),[IO.Path]::GetFullPath($expected[$i]),[StringComparison]::OrdinalIgnoreCase)){throw 'process path mismatch'}}elseif($a[$i] -cne $expected[$i]){throw 'process argument mismatch'}}
 Write-Output 'FIXTURE_PROCESS_IDENTITY_PASS'
}catch{Write-Error 'fixture process identity rejected' -ErrorAction Continue;exit 1}
