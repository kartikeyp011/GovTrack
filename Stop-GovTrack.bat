@echo off
setlocal
taskkill /FI "WINDOWTITLE eq GovTrack Server*" /T /F >nul 2>&1
if %errorlevel%==0 (
  echo GovTrack server stopped.
) else (
  echo No "GovTrack Server" window found.
)
endlocal
