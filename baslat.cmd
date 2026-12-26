@echo off
chcp 65001 >nul
cd /d "%~dp0"
where npm >nul 2>&1
if errorlevel 1 (
  echo Node.js gerekli. Kurmak icin: winget install OpenJS.NodeJS.LTS
  pause
  exit /b 1
)
if not exist node_modules call npm ci
node bin\riffcoach.mjs
pause
