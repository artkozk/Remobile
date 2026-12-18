@echo off
setlocal
chcp 65001 >nul
title Remobile
if not exist "%~dp0livesklad_drop.py" (
  echo Распакуйте весь комплект в отдельную папку.
  pause
  exit /b 1
)
if "%~1"=="" (
  python -I -S -B -X utf8 "%~dp0livesklad_drop.py"
) else (
  python -I -S -B -X utf8 "%~dp0livesklad_drop.py" "%~f1"
)
set "RESULT=%ERRORLEVEL%"
pause
exit /b %RESULT%
