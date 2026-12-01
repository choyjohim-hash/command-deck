@echo off
where.exe py >nul 2>&1
if not errorlevel 1 (
  py -3 "%~dp0serve-room.py"
  if errorlevel 1 pause
  exit /b
)
where.exe python >nul 2>&1
if not errorlevel 1 (
  python "%~dp0serve-room.py"
  if errorlevel 1 pause
  exit /b
)
start "" "%~dp0dist\index.html"
