@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0"
powershell.exe -NoProfile -NonInteractive -File "%~dp0preflight-readonly.ps1" -Root "%~dp0."
if errorlevel 1 echo Initial read-only review incomplete.
powershell.exe -NoProfile -NonInteractive -File "%~dp0migration-preflight.ps1" -Root "%~dp0."
if errorlevel 1 echo Additional read-only review incomplete. No changes made.
pause
