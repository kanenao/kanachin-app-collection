# Read-only diagnostic launcher. Select existing start.cmd/start-board.cmd;
# never copy these files, alter existing server or start a server process.
param([string]$Root='')
$ErrorActionPreference='Stop'
# Process-only policy is allowed only when no Windows group policy applies.
try {
 Import-Module ([IO.Path]::Combine($PSHOME,'Modules\Microsoft.PowerShell.Security\Microsoft.PowerShell.Security.psd1')) -ErrorAction Stop
 if((Get-ExecutionPolicy -Scope MachinePolicy) -ne 'Undefined' -or (Get-ExecutionPolicy -Scope UserPolicy) -ne 'Undefined'){Write-Output 'diagnostic=MANAGED_POLICY_BLOCKED; no changes made';exit 3}
} catch {Write-Output 'diagnostic=POLICY_CHECK_FAILED; no changes made';exit 3}
try {
 if(-not $Root){
  Add-Type -AssemblyName System.Windows.Forms
  $dlg=New-Object System.Windows.Forms.OpenFileDialog
  $dlg.Title='LIVE Ranking Server: select existing start.cmd or start-board.cmd'
  $dlg.Filter='Ranking launcher (start.cmd;start-board.cmd)|start.cmd;start-board.cmd'
  $dlg.CheckFileExists=$true
  $dlg.Multiselect=$false
  try {
   if($dlg.ShowDialog() -ne [Windows.Forms.DialogResult]::OK){Write-Output 'diagnostic=CANCELLED; no changes made';exit 0}
   if([IO.Path]::GetFileName($dlg.FileName) -notin @('start.cmd','start-board.cmd')){throw 'unexpected filename'}
   $Root=[IO.Path]::GetDirectoryName($dlg.FileName)
  } finally {$dlg.Dispose()}
 }
 $Root=(Resolve-Path -LiteralPath $Root).Path
 foreach($name in @('supervisor.cjs','updater.cjs','start.cmd')){
  if(-not(Test-Path -LiteralPath (Join-Path $Root $name) -PathType Leaf)){throw 'not ranking root'}
 }
} catch {Write-Output 'diagnostic=INVALID_SERVER_FOLDER; no changes made';exit 2}
& powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'preflight-readonly.ps1') -Root $Root
$first=$LASTEXITCODE
& powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot 'migration-preflight.ps1') -Root $Root
$second=$LASTEXITCODE
if($first -ne 0 -or $second -ne 0){Write-Output 'diagnostic=INCOMPLETE; no changes made';exit 2}
Write-Output 'diagnostic=FINISHED_READ_ONLY; no changes made'
