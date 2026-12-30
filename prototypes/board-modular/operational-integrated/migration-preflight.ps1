# Read-only migration review supplement. No ACL/task/service/process changes.
param([string]$Root = $PSScriptRoot,[string]$ExpectedBootstrapKeySHA256 = '')
$ErrorActionPreference='Stop'
function Read-Sha256([string]$FilePath) {
 $stream=[IO.File]::Open($FilePath,[IO.FileMode]::Open,[IO.FileAccess]::Read,[IO.FileShare]::ReadWrite)
 $sha=[Security.Cryptography.SHA256]::Create()
 try { return [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','').ToLowerInvariant() }
 finally { $sha.Dispose();$stream.Dispose() }
}

function State([string]$Name,[object]$Value){Write-Output ($Name+'='+[string]$Value)}
try{$Root=(Resolve-Path -LiteralPath $Root).Path}catch{State 'root' 'UNKNOWN';exit 2}
function ExactHash([string]$Name,[string]$Expected){
 try{$f=Join-Path $Root $Name;if(-not(Test-Path -LiteralPath $f -PathType Leaf)){State ($Name+'_hash') 'MISSING';return};$h=(Read-Sha256 $f);State ($Name+'_hash') $(if($h -eq $Expected){'MATCH'}else{'REVIEW_REQUIRED'})}catch{State ($Name+'_hash') 'UNKNOWN'}
}
ExactHash 'supervisor.cjs' 'cb3d5710ebe0a52c977b236c3ce455c7e2057805fc17227c6fe990002db3b1eb'
ExactHash 'updater.cjs' 'a6f363e13f1e0c760b8efe3729158fa95c5ce593bde10ecdd92a4140e2b97290'
ExactHash 'start.cmd' 'd5126f9571da3049de599df91e06003f86bd79eef28d1ae534b043bc6f0da14e'
State 'start_board_present' (Test-Path -LiteralPath (Join-Path $Root 'start-board.cmd') -PathType Leaf)
try{
 $acl=[IO.Directory]::GetAccessControl($Root)
 $rules=$acl.GetAccessRules($true,$true,[Security.Principal.SecurityIdentifier])
 $broad=@('S-1-1-0','S-1-5-11','S-1-5-32-545')
 $write=[int]([Security.AccessControl.FileSystemRights]::WriteData -bor [Security.AccessControl.FileSystemRights]::CreateFiles -bor [Security.AccessControl.FileSystemRights]::AppendData -bor [Security.AccessControl.FileSystemRights]::WriteAttributes -bor [Security.AccessControl.FileSystemRights]::Delete -bor [Security.AccessControl.FileSystemRights]::ChangePermissions -bor [Security.AccessControl.FileSystemRights]::TakeOwnership)
 $broadWrite=@($rules|Where-Object {$_.AccessControlType -eq 'Allow' -and $broad -contains $_.IdentityReference.Value -and (([int]$_.FileSystemRights -band $write) -ne 0)}).Count
 State 'root_broad_write_allow_rules' $broadWrite
 State 'root_acl_review' $(if($broadWrite -gt 0){'REVIEW_REQUIRED'}else{'NO_BROAD_RULE_FOUND_NOT_A_PROOF'})
}catch{State 'root_acl_review' 'UNKNOWN'}
try{
 $p=Get-Item -LiteralPath $Root -Force;$reparse=$false
 while($null -ne $p){if(($p.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0){$reparse=$true};$p=$p.Parent}
 State 'ancestor_reparse' $reparse
}catch{State 'ancestor_reparse' 'UNKNOWN'}
try{
 $port=@(Get-NetTCPConnection -State Listen -ErrorAction Stop|Where-Object {$_.LocalPort -in @(3001,3002)})
 State 'ranking_port_listener_count' $port.Count
}catch{State 'ranking_port_listener_count' 'UNKNOWN'}
try{
 $keyPath=Join-Path $Root 'trusted-bootstrap-public.pem'
 if($ExpectedBootstrapKeySHA256 -notmatch '^[a-f0-9]{64}$'){State 'bootstrap_public_key' 'EXPECTED_FINGERPRINT_NOT_PROVISIONED'}
 elseif(-not(Test-Path -LiteralPath $keyPath -PathType Leaf)){State 'bootstrap_public_key' 'MISSING'}
 else{State 'bootstrap_public_key' $(if((Read-Sha256 $keyPath) -eq $ExpectedBootstrapKeySHA256){'MATCH'}else{'REVIEW_REQUIRED'})}
}catch{State 'bootstrap_public_key' 'UNKNOWN'}
State 'autostart_stop_proof' 'OPERATOR_VERIFICATION_REQUIRED'
State 'read_only_result' 'NOT_INSTALL_APPROVAL; no changes made; actual migration must verify stopped exact process/tasks/service/startup and protected staging'
