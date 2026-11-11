@echo off
title BABYLON TACTICAL MULTIVIEW
echo ==========================================================
echo   BABYLON TACTICAL MULTIVIEW // LAUNCHER WINDOWS
echo ==========================================================

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [!] Node.js n'a pas ete detecte.
    echo [!] Veuillez telecharger et installer Node.js v20+ depuis https://nodejs.org
    pause
    exit /b 1
)

echo [*] Version Node detectee:
call node -v

if not exist node_modules (
    echo [*] Installation des dependances (npm install)...
    call npm install
)

echo [*] Lancement du serveur sur http://localhost:3000 ...
call npm run dev
pause
