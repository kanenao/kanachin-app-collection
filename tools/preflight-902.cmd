@echo off
cd /d "%~dp0"
title KANACHIN Ranking V23 Readiness
powershell.exe -NoLogo -NoProfile -File "%~dp0preflight-902.ps1"
echo.
echo Please report the PASS / CHECK / UNVERIFIED lines only.
pause
