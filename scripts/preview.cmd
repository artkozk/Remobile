@echo off
setlocal
set "NODE_OPTIONS="
set "NODE_PATH="
set "HOME_PREVIEW=%~dp0"
if not exist "%HOME_PREVIEW%scripts\preview.mjs" set "HOME_PREVIEW=%~dp0..\"
set "PREVIEW_RUNTIME=%HOME_PREVIEW%runtime\node.exe"
if not exist "%PREVIEW_RUNTIME%" set "PREVIEW_RUNTIME=%CD%\work\runtime\node_modules\node-win-x64\bin\node.exe"
if not exist "%PREVIEW_RUNTIME%" (
  echo Remobile Preview requires the bundled runtime\node.exe ^(Node.js 24^).
  pause
  exit /b 1
)
if not exist "%HOME_PREVIEW%scripts\preview.mjs" (
  echo Extract the complete Remobile Preview archive before starting.
  pause
  exit /b 1
)
set "PREVIEW_PORT=%~1"
if not defined PREVIEW_PORT set "PREVIEW_PORT=12181"
"%PREVIEW_RUNTIME%" "%HOME_PREVIEW%scripts\preview.mjs" "%PREVIEW_PORT%"
if errorlevel 1 (
  pause
  exit /b 1
)
endlocal
