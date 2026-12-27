@echo off
setlocal
cd /d "%~dp0"
if not exist ".reporter\Scripts\python.exe" (
 echo Install the local reporter Python environment first.
 pause
 exit /b 1
)
".reporter\Scripts\python.exe" "authorized-local-reporter-530.py"
pause
