@echo off
setlocal
chcp 65001 >nul
title CYBER ERA - Launcher Local

set "SCRIPT=%~dp0scripts\start-local.ps1"
if not exist "%SCRIPT%" (
    echo [ERRO] Script de inicializacao nao encontrado em: %SCRIPT%
    pause
    exit /b 1
)

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT%" %*
set "EXIT_CODE=%ERRORLEVEL%"

if not "%EXIT_CODE%"=="0" (
    echo.
    echo [ERRO] A inicializacao terminou com codigo %EXIT_CODE%.
    echo        Verifique as mensagens acima para corrigir o problema.
    echo.
    pause
)

exit /b %EXIT_CODE%
