@echo off
setlocal
echo ========================================================================
echo    FOUNDRY // Agentic Architect Skills ^& Interactive Combat Studio
echo ========================================================================

where python >nul 2>&1
if %ERRORLEVEL% equ 0 (
    python quickstart.py
    goto :eof
)

where py >nul 2>&1
if %ERRORLEVEL% equ 0 (
    py quickstart.py
    goto :eof
)

where npm >nul 2>&1
if %ERRORLEVEL% equ 0 (
    echo Python not found, falling back to npm run dev...
    call npm install
    call npm run dev
    goto :eof
)

echo Error: Neither Python 3 nor Node.js was found on PATH.
echo Please install Python 3 or Node.js to run FOUNDRY.
pause
