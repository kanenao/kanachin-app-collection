@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0"
powershell.exe -NoProfile -NonInteractive -File "%~dp0preflight-readonly.ps1" -Root "%~dp0."
if errorlevel 1 echo Preflight incomplete. No changes made.
pause
