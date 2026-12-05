@echo off
setlocal EnableExtensions
chcp 65001 >nul

cd /d "%~dp0"

echo.
echo PNP ENGINE - Quickstart
echo.

where node >nul 2>nul
if errorlevel 1 goto :node_missing

where corepack >nul 2>nul
if errorlevel 1 goto :corepack_missing

echo Pruefe Abhaengigkeiten ...
call corepack pnpm install --frozen-lockfile
if errorlevel 1 goto :failed

if not defined PNP_ENGINE_HOST set "PNP_ENGINE_HOST=0.0.0.0"
if not defined PNP_ENGINE_PORT set "PNP_ENGINE_PORT=3000"

echo.
echo Baue Server und Web-App ...
call corepack pnpm run build
if errorlevel 1 goto :failed

echo.
echo Starte den Server auf Port %PNP_ENGINE_PORT% ...
echo Die Adressen fuer Spielleitung, Spieler und Leinwand sowie die
echo Spielleiter-PIN erscheinen gleich in diesem Fenster.
echo.
echo Fragt die Windows-Firewall nach, den Zugriff im PRIVATEN Netzwerk erlauben.
echo Beenden mit Strg+C.
echo.

call corepack pnpm --filter @pnp-engine/server run start
if errorlevel 1 goto :failed

echo.
echo Der Server wurde beendet.
pause
exit /b 0

:node_missing
echo Node.js wurde nicht gefunden. Installiere Node.js 22.22.0 oder neuer (https://nodejs.org) und starte erneut.
goto :failed

:corepack_missing
echo Corepack wurde nicht gefunden. Installiere eine aktuelle Node.js-Version und starte erneut.
goto :failed

:failed
echo.
echo Quickstart konnte nicht abgeschlossen werden.
pause
exit /b 1
