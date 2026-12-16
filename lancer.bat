@echo off
rem Starts IozyCore (API, database and web app) and opens it in the browser.
rem Usage: lancer.bat          reuse the existing images (fast)
rem        lancer.bat build    rebuild first, to test the latest code
cd /d "%~dp0iozycore\backend" || exit /b 1
if /i "%1"=="build" (
  docker compose up -d --build
) else (
  docker compose up -d
)
if errorlevel 1 (
  echo Docker failed to start IozyCore.
  pause
  exit /b 1
)
timeout /t 3 /nobreak >nul
start "" http://localhost:8081/
