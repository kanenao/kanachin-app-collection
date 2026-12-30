@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0"
set "KANACHIN_DIAG_DIR=%~dp0"
echo KANACHIN read-only diagnostic v2
rem Validate only the included reviewed scripts before a process-only policy option.
powershell.exe -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop'; $stage='policy'; try { Import-Module ([IO.Path]::Combine($PSHOME,'Modules\Microsoft.PowerShell.Security\Microsoft.PowerShell.Security.psd1')) -ErrorAction Stop; if((Get-ExecutionPolicy -Scope MachinePolicy) -ne 'Undefined' -or (Get-ExecutionPolicy -Scope UserPolicy) -ne 'Undefined'){exit 3}; $stage='hash'; $expected=@{'migration-diagnostic-launch.ps1'='5740244949c0a0439ffdf85d11f4f5a528b84db60326514a6f5f302b7e4799cf';'preflight-readonly.ps1'='4de410e367f76a3dadc1d82050e03717774f260441be02798a096a938ca3834e';'migration-preflight.ps1'='f7f398990b5837cd392c2fdce6e5ef199dc4c9f4f0af66a224c2bd206178a926'}; foreach($name in $expected.Keys){$f=[IO.Path]::Combine($env:KANACHIN_DIAG_DIR,$name); $h=[Security.Cryptography.SHA256]::Create(); try {$actual=[BitConverter]::ToString($h.ComputeHash([IO.File]::ReadAllBytes($f))).Replace('-','').ToLowerInvariant()} finally {$h.Dispose()}; if($actual -ne $expected[$name]){Write-Output ('diagnostic_guard_hash_mismatch='+$name);exit 4}}; exit 0} catch {Write-Output ('diagnostic_guard_stage='+$stage);Write-Output ('diagnostic_guard_error='+$_.Exception.GetType().Name);exit 4}"
if errorlevel 4 goto invalid
if errorlevel 3 goto managed
if errorlevel 1 goto invalid
if "%~1"=="" (
 powershell.exe -NoProfile -STA -ExecutionPolicy Bypass -File "%~dp0migration-diagnostic-launch.ps1"
) else (
 powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "%~dp0migration-diagnostic-launch.ps1" -Root "%~1"
)
set "DIAG_RC=%ERRORLEVEL%"
if not "%DIAG_RC%"=="0" echo Diagnostic incomplete. No changes made.
goto finish
:managed
echo diagnostic=MANAGED_POLICY_BLOCKED; no changes made. Contact your administrator.
set "DIAG_RC=3"
goto finish
:invalid
echo diagnostic=SCRIPT_HASH_OR_POLICY_CHECK_FAILED; no changes made. Re-extract the reviewed ZIP.
set "DIAG_RC=4"
:finish
pause
exit /b %DIAG_RC%
