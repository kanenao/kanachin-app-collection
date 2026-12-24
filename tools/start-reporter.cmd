@echo off
setlocal
cd /d "%~dp0"
if not exist ".reporter\Scripts\python.exe" (
  echo Reporter Python environment not found. Put this file in the ranking server folder.
  pause
  exit /b 1
)
if not exist "live-report-agent.py" (
  echo live-report-agent.py not found. Extract both files to the same folder.
  pause
  exit /b 1
)
echo KANACHIN LIVE Reporter
powershell.exe -NoLogo -NoProfile -Command "$confirm=Read-Host 'If all target streams permit reporting and publication, type YES'; if($confirm.Trim() -ne 'YES'){Write-Host 'Stopped'; exit 1}; $null=Read-Host 'Copy the connection key on the Reporter web page. Do not paste here; press Enter' -AsSecureString; $token=([string](Get-Clipboard -Raw)).Trim(); if($token -notmatch '^(?:[a-f0-9]{64}|v2\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{192})$'){Write-Host 'Invalid key format. Copy the connection key, not the home link key or command.'; exit 2}; $env:LIVE_REPORT_AGENT_TOKEN=$token; try { & './.reporter/Scripts/python.exe' './live-report-agent.py' --targets all --authorized } finally { Remove-Item Env:LIVE_REPORT_AGENT_TOKEN -ErrorAction SilentlyContinue }"
pause
endlocal
