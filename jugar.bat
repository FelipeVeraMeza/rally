@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Falta Node.js: https://nodejs.org & pause & exit /b 1)
echo Para cerrar el juego, cierra esta ventana.
node servidor.mjs --abrir
pause
