@echo off
setlocal
echo Read-only GitHub signing preparation check. No changes, keys or passwords.
if defined NODE_OPTIONS (
 echo STOP_NODE_OPTIONS
 pause
 exit /b 2
)
if not exist "%ProgramFiles%\nodejs\node.exe" (
 echo STOP_NODE_NOT_FOUND
 pause
 exit /b 2
)
"%ProgramFiles%\nodejs\node.exe" "%~dp0read-only-github.cjs" --readonly
set "RESULT=%ERRORLEVEL%"
echo No changes were made. Do not send credentials or keys.
pause
exit /b %RESULT%
