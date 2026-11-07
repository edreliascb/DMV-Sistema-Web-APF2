@echo off
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File ".\CONFIGURAR_SOLO_WHATSAPP.ps1"
echo.
pause
