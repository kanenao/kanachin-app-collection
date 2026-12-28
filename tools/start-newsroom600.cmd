@echo off
setlocal
cd /d "%~dp0"
if exist ".reporter\Scripts\python.exe" (
 ".reporter\Scripts\python.exe" -X utf8 "newsroom600.py" --setup
) else (
 python -X utf8 "newsroom600.py" --setup
)
pause
