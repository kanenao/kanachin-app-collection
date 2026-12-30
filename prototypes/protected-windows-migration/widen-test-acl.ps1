param([Parameter(Mandatory=$true)][string]$Path)
$ErrorActionPreference='Stop'
if($env:RANKING_PROTECTED_MIGRATION_FIXTURE -ne '1'){throw 'fixture only'}
$full=[IO.Path]::GetFullPath($Path)
if(-not $full.StartsWith([IO.Path]::GetTempPath(),[StringComparison]::OrdinalIgnoreCase) -or $full -notmatch '[\\/]protected-maintenance-proof-[A-Za-z0-9]+[\\/]case-[A-Za-z0-9]+[\\/]install[\\/]updater\.cjs$'){throw 'not fixture file'}
$acl=Get-Acl -LiteralPath $full
$acl.AddAccessRule([System.Security.AccessControl.FileSystemAccessRule]::new([System.Security.Principal.SecurityIdentifier]::new('S-1-1-0'),'Write','Allow'))
Set-Acl -LiteralPath $full -AclObject $acl
