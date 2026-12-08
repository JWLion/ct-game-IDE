@echo off
setlocal
cd /d "%~dp0"
set "CT_NODE="
for /f "delims=" %%N in ('where node 2^>nul') do if not defined CT_NODE set "CT_NODE=%%N"
if not defined CT_NODE if exist ".sites-runtime\node-path.txt" set /p CT_NODE=<".sites-runtime\node-path.txt"
if defined CT_NODE if not exist "%CT_NODE%" set "CT_NODE="
if not defined CT_NODE for /d %%R in ("%ProgramFiles%\WindowsApps\OpenAI.CodexPrimaryRuntime.*") do if exist "%%R\dependencies\node\bin\node.exe" set "CT_NODE=%%R\dependencies\node\bin\node.exe"
if not defined CT_NODE (
  echo Node.js 24 or newer is required. Install it from https://nodejs.org
  pause
  exit /b 1
)
"%CT_NODE%" scripts/launch-local.mjs %*
if errorlevel 1 pause
