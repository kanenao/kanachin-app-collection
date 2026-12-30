param([Parameter(Mandatory=$true)][string]$Base,[Parameter(Mandatory=$true)][string]$Zip)
$ErrorActionPreference='Stop'
$fixture=Join-Path ([IO.Path]::GetTempPath()) ('diag693-'+[Guid]::NewGuid().ToString('N'))
try {
 New-Item -ItemType Directory -Path $fixture | Out-Null
 foreach($name in @('supervisor.cjs','updater.cjs','start.cmd')) { Copy-Item -LiteralPath (Join-Path $Base $name) -Destination $fixture }
 Expand-Archive -LiteralPath $Zip -DestinationPath $fixture
 $names=@('supervisor.cjs','updater.cjs','start.cmd','migration-preflight.cmd','migration-preflight.ps1','preflight-readonly.ps1','README.txt')
 $before=@{}; foreach($name in $names){$before[$name]=(Get-FileHash (Join-Path $fixture $name)).Hash}
 Push-Location $fixture
 try { $capture=(& cmd.exe /d /s /c 'call migration-preflight.cmd <nul' 2>&1 | Out-String) } finally { Pop-Location }
 foreach($expected in @('supervisor.cjs_match=YES','updater.cjs_match=YES','start.cmd_match=YES','supervisor.cjs_hash=MATCH','updater.cjs_hash=MATCH','start.cmd_hash=MATCH','bootstrap_public_key=EXPECTED_FINGERPRINT_NOT_PROVISIONED','autostart_stop_proof=OPERATOR_VERIFICATION_REQUIRED','read_only_result=NOT_INSTALL_APPROVAL')) {
  if(-not $capture.Contains($expected)){throw "Diagnostic expected marker absent: $expected"}
 }
 if($capture.Contains($fixture)){throw 'Diagnostic unexpectedly emitted fixture path'}
 foreach($name in $names){if((Get-FileHash (Join-Path $fixture $name)).Hash -ne $before[$name]){throw 'Diagnostic modified input'}}
 $after=@(Get-ChildItem -LiteralPath $fixture -Force -File).Count
 if($after -ne $names.Count){throw 'Diagnostic generated unexpected file'}
 Write-Host 'Windows one-click diagnostic ran actual original file fixture; exact hash checks, no key provision, no mutation, no path output'
}finally{if(Test-Path -LiteralPath $fixture){Remove-Item -LiteralPath $fixture -Recurse -Force}}
