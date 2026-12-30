@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0"
if "%~1"=="" (
 powershell.exe -NoProfile -STA -File "%~dp0migration-diagnostic-launch.ps1"
) else (
 powershell.exe -NoProfile -NonInteractive -File "%~dp0migration-diagnostic-launch.ps1" -Root "%~1"
)
if errorlevel 1 echo Diagnostic incomplete. No changes made.
pause
