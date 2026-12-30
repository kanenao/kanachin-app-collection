param([Parameter(Mandatory=$true)][string]$Path,[switch]$Ancestor)
$ErrorActionPreference='Stop'
if($env:RANKING_PROTECTED_MIGRATION_FIXTURE -ne '1'){throw 'fixture only'}
$full=[IO.Path]::GetFullPath($Path)
if(-not $full.StartsWith([IO.Path]::GetTempPath(),[StringComparison]::OrdinalIgnoreCase)){throw 'not fixture path'}
if($Ancestor){
 if($full -notmatch '[\\/]protected-maintenance-proof-[A-Za-z0-9]+[\\/]case-[A-Za-z0-9]+$' -or -not (Test-Path -LiteralPath $full -PathType Container)){throw 'not fixture ancestor'}
 $right='DeleteSubdirectoriesAndFiles'
}else{
 if($full -notmatch '[\\/]protected-maintenance-proof-[A-Za-z0-9]+[\\/]case-[A-Za-z0-9]+[\\/]install[\\/]updater\.cjs$' -or -not (Test-Path -LiteralPath $full -PathType Leaf)){throw 'not fixture file'}
 $right='Write'
}
if((Get-Item -LiteralPath $full).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'unsafe fixture path'}
$acl=Get-Acl -LiteralPath $full
$acl.AddAccessRule([System.Security.AccessControl.FileSystemAccessRule]::new([System.Security.Principal.SecurityIdentifier]::new('S-1-1-0'),[System.Security.AccessControl.FileSystemRights]$right,'Allow'))
Set-Acl -LiteralPath $full -AclObject $acl
