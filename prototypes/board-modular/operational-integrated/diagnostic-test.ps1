param([Parameter(Mandatory=$true)][string]$Base,[Parameter(Mandatory=$true)][string]$Zip)
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$false
$priorPolicyEnv=[Environment]::GetEnvironmentVariable('PSExecutionPolicyPreference','Process')
function PolicySnapshot { return ((& powershell.exe -NoProfile -NonInteractive -Command 'Get-ExecutionPolicy -List | ForEach-Object { [string]$_.Scope + "=" + [string]$_.ExecutionPolicy }') -join '|') }
$fixture=Join-Path ([IO.Path]::GetTempPath()) ('diag693-'+[Guid]::NewGuid().ToString('N'))
try {
 New-Item -ItemType Directory -Path $fixture | Out-Null
 $diagnostics=Join-Path $fixture 'separate diagnostic files'; $server=Join-Path $fixture 'original server'
 New-Item -ItemType Directory -Path $diagnostics,$server | Out-Null
 foreach($name in @('supervisor.cjs','updater.cjs','start.cmd')) { Copy-Item -LiteralPath (Join-Path $Base $name) -Destination $server }
 Expand-Archive -LiteralPath $Zip -DestinationPath $diagnostics
 $names=@('supervisor.cjs','updater.cjs','start.cmd')|ForEach-Object {Join-Path $server $_}
 $names+=@('migration-diagnostic.cmd','migration-diagnostic-launch.ps1','migration-preflight.ps1','preflight-readonly.ps1','README.txt')|ForEach-Object {Join-Path $diagnostics $_}
 # Simulate downloaded files and restricted child PowerShell without modifying any machine/user policy.
 $env:PSExecutionPolicyPreference='Restricted'
 $beforePolicy=PolicySnapshot
 $effective=(& powershell.exe -NoProfile -NonInteractive -Command 'Get-ExecutionPolicy -Scope Process') -join ''
 if($effective -ne 'Restricted'){throw 'restricted process policy fixture missing'}
 $downloaded=@('migration-diagnostic-launch.ps1','migration-preflight.ps1','preflight-readonly.ps1')|ForEach-Object {Join-Path $diagnostics $_}
 foreach($name in $downloaded){Set-Content -LiteralPath $name -Stream Zone.Identifier -Value "[ZoneTransfer]`r`nZoneId=3"}
 $oldBlocked=(& powershell.exe -NoProfile -NonInteractive -File (Join-Path $diagnostics 'migration-diagnostic-launch.ps1') -Root $server 2>&1 | Out-String)
 if($LASTEXITCODE -eq 0 -or $oldBlocked.Contains('FINISHED_READ_ONLY')){throw 'prior restricted execution failure not reproduced'}
 Write-Host 'Original no-process-option launcher blocked under Restricted policy as expected (download zone present)'
 $before=@{}; foreach($name in $names){$before[$name]=(Get-FileHash $name).Hash}
 Push-Location $diagnostics
 try {
  $proc=New-Object System.Diagnostics.ProcessStartInfo
  $proc.FileName='cmd.exe';$proc.Arguments='/d /s /c "call migration-diagnostic.cmd "'+$server+'" <nul"'
  $proc.WorkingDirectory=$diagnostics;$proc.UseShellExecute=$false;$proc.RedirectStandardOutput=$true;$proc.RedirectStandardError=$true
  $running=[System.Diagnostics.Process]::Start($proc)
  $stdout=$running.StandardOutput.ReadToEndAsync();$stderr=$running.StandardError.ReadToEndAsync()
  if(-not $running.WaitForExit(120000)){throw 'diagnostic fixture timeout'}
  $capture=$stdout.GetAwaiter().GetResult()+$stderr.GetAwaiter().GetResult()
 } finally { Pop-Location }
 foreach($expected in @('supervisor.cjs_match=YES','updater.cjs_match=YES','start.cmd_match=YES','supervisor.cjs_hash=MATCH','updater.cjs_hash=MATCH','start.cmd_hash=MATCH','bootstrap_public_key=EXPECTED_FINGERPRINT_NOT_PROVISIONED','autostart_stop_proof=OPERATOR_VERIFICATION_REQUIRED','read_only_result=NOT_INSTALL_APPROVAL','diagnostic=FINISHED_READ_ONLY')) {
  if(-not $capture.Contains($expected)){Write-Host ($capture.Replace($fixture,'<FIXTURE>'));throw "Diagnostic expected marker absent: $expected"}
 }
 if($capture.Contains($fixture)){throw 'Diagnostic unexpectedly emitted fixture path'}
 foreach($name in $names){if((Get-FileHash $name).Hash -ne $before[$name]){throw 'Diagnostic modified input'}}
 $after=@(Get-ChildItem -LiteralPath $fixture -Force -File -Recurse).Count
 if($after -ne $names.Count){throw 'Diagnostic generated unexpected file'}
 $tokens=$null;$errors=$null;[void][System.Management.Automation.Language.Parser]::ParseFile((Join-Path $diagnostics 'migration-diagnostic-launch.ps1'),[ref]$tokens,[ref]$errors)
 if($errors.Count -ne 0){throw 'file selector syntax invalid'}
 $invalid=(& powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File (Join-Path $diagnostics 'migration-diagnostic-launch.ps1') -Root $diagnostics 2>&1|Out-String)
 if($LASTEXITCODE -ne 2 -or -not $invalid.Contains('diagnostic=INVALID_SERVER_FOLDER')){throw 'invalid path not rejected'}
 foreach($name in $downloaded){if(-not ((Get-Content -LiteralPath $name -Stream Zone.Identifier -Raw).Contains('ZoneId=3'))){throw 'download zone marker was changed'}}
 if((PolicySnapshot) -ne $beforePolicy){throw 'execution policy changed'}
 $tamper=Join-Path $diagnostics 'migration-preflight.ps1';$originalBytes=[IO.File]::ReadAllBytes($tamper)
 try{
  Add-Content -LiteralPath $tamper -Value '# fixture tamper'
  $rejected=[System.Diagnostics.Process]::Start($proc)
  $outTask=$rejected.StandardOutput.ReadToEndAsync();$errTask=$rejected.StandardError.ReadToEndAsync()
  if(-not $rejected.WaitForExit(120000)){throw 'tamper test timeout'}
  $out=$outTask.GetAwaiter().GetResult()+$errTask.GetAwaiter().GetResult()
  if($rejected.ExitCode -ne 4 -or -not $out.Contains('SCRIPT_HASH_OR_POLICY_CHECK_FAILED') -or $out.Contains('FINISHED_READ_ONLY')){throw 'modified script not rejected'}
 }finally{[IO.File]::WriteAllBytes($tamper,$originalBytes)}
 if((PolicySnapshot) -ne $beforePolicy){throw 'execution policy changed on rejection'}
 Write-Host 'Windows restricted/downloaded read-only CMD recovered; SHA check rejects modified scripts; no policy/zone/file mutation, no key provision or path output'
}finally{[Environment]::SetEnvironmentVariable('PSExecutionPolicyPreference',$priorPolicyEnv,'Process');if(Test-Path -LiteralPath $fixture){Remove-Item -LiteralPath $fixture -Recurse -Force}}

# Expected invalid-folder exit 2 is explicitly asserted above; all fixtures passed.
exit 0
