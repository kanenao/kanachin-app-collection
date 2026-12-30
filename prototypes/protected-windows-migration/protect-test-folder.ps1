param([Parameter(Mandatory=$true)][string]$Path)
$ErrorActionPreference='Stop'
if($env:RANKING_PROTECTED_MIGRATION_FIXTURE -ne '1'){throw 'fixture only'}
$full=[IO.Path]::GetFullPath($Path)
if(-not $full.StartsWith([IO.Path]::GetTempPath(),[StringComparison]::OrdinalIgnoreCase) -or [IO.Path]::GetFileName($full) -notmatch '^protected-maintenance-proof-[A-Za-z0-9]+$'){throw 'not fixture folder'}
if((Get-Item -LiteralPath $full).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'unsafe fixture'}
$me=[System.Security.Principal.WindowsIdentity]::GetCurrent().User
$acl=Get-Acl -LiteralPath $full
$acl.SetAccessRuleProtection($true,$false)
foreach($rule in @($acl.Access)){$acl.RemoveAccessRuleSpecific($rule)}
$acl.SetOwner($me)
foreach($sid in @($me,[System.Security.Principal.SecurityIdentifier]::new('S-1-5-18'),[System.Security.Principal.SecurityIdentifier]::new('S-1-5-32-544'))){
 $acl.AddAccessRule([System.Security.AccessControl.FileSystemAccessRule]::new($sid,'FullControl','ContainerInherit,ObjectInherit','None','Allow'))
}
Set-Acl -LiteralPath $full -AclObject $acl
