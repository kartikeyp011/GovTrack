@echo off
setlocal
cd /d "%~dp0"

netstat -ano | findstr ":3000 " | findstr "LISTENING" >nul
if %errorlevel%==0 (
  echo GovTrack is already running on http://localhost:3000
  goto :open_browser
)

if not exist ".next\BUILD_ID" (
  echo Building GovTrack for first launch...
  call npm run build
  if errorlevel 1 (
    echo Build failed. Press any key to exit.
    pause >nul
    exit /b 1
  )
)

echo Checking database migrations...
call npx prisma migrate deploy >nul 2>&1

echo Starting GovTrack server on http://localhost:3000 ...
start "GovTrack Server" /min cmd /c "npm run start"
timeout /t 2 /nobreak >nul

:open_browser
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app=http://localhost:3000
) else if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" --app=http://localhost:3000
) else if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app=http://localhost:3000
) else (
  start "" "http://localhost:3000"
)

endlocal
