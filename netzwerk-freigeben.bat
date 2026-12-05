@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
if not defined PNP_ENGINE_PORT set "PNP_ENGINE_PORT=3000"

echo.
echo PNP Engine - Netzwerkfreigabe
echo.
echo Damit Handys im selben WLAN den Spielserver erreichen, wird
echo   - eine Freigabe fuer TCP-Port %PNP_ENGINE_PORT% angelegt (nur lokales Netz) und
echo   - eventuelle Sperrregeln von Windows fuer Node.js entfernt.
echo Dafuer fragt Windows gleich nach Administratorrechten.
echo.
choice /c JN /m "Fortfahren"
if errorlevel 2 exit /b 0

powershell -NoProfile -Command "Start-Process powershell -Verb RunAs -Wait -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File','\"%~dp0tools\netzwerk-freigeben.ps1\"','-Port','%PNP_ENGINE_PORT%'"
if errorlevel 1 (
  echo Die Freigabe wurde abgebrochen oder abgelehnt.
  exit /b 1
)
exit /b 0
