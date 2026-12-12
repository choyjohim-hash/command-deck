@echo off
setlocal
curl.exe --noproxy "*" -fsS --max-time 3 http://127.0.0.1:8721/cinema.html 2>nul | findstr /i /c:"cinema-room.js" >nul
if not errorlevel 1 (
  start "" "http://127.0.0.1:8721/cinema.html"
  exit /b
)
python.exe "%~dp0serve-room.py" --port 8721 --cinema
if errorlevel 1 pause
