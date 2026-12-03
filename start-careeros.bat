@echo off
cd /d "%~dp0"
set "NODE_EXE=node"
where node >nul 2>nul
if errorlevel 1 (
  if exist "C:\Program Files\nodejs\node.exe" set "NODE_EXE=C:\Program Files\nodejs\node.exe"
)
echo Starting CareerOS on http://localhost:8080 ...
start "" http://localhost:8080
"%NODE_EXE%" server/index.js
pause
