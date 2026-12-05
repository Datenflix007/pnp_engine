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

rem Die Projektskripte rufen intern "pnpm" auf. Ist pnpm nicht im PATH
rem (Corepack nicht aktiviert, dafuer fehlen oft Adminrechte), legen wir
rem einen kleinen Shim an, der "corepack pnpm" aufruft.
where pnpm >nul 2>nul
if not errorlevel 1 goto :pnpm_ready
if not exist ".tools" mkdir ".tools"
> ".tools\pnpm.cmd" echo @corepack pnpm %%*
set "PATH=%~dp0.tools;%PATH%"
where pnpm >nul 2>nul
if errorlevel 1 goto :pnpm_missing

:pnpm_ready
set "COREPACK_ENABLE_DOWNLOAD_PROMPT=0"
set "npm_config_update_notifier=false"

echo Pruefe Abhaengigkeiten ...
call pnpm install --frozen-lockfile
if errorlevel 1 goto :failed

if not defined PNP_ENGINE_HOST set "PNP_ENGINE_HOST=0.0.0.0"
if not defined PNP_ENGINE_PORT set "PNP_ENGINE_PORT=3000"

rem Firewall: Ohne Freigabe erreichen Handys den Server nicht.
netsh advfirewall firewall show rule name="PNP Engine" >nul 2>nul
if not errorlevel 1 goto :firewall_ready
echo.
echo Fuer Handys im WLAN braucht der Server eine Freigabe in der Windows-Firewall.
choice /c JN /t 20 /d J /m "Jetzt einrichten (Windows fragt nach Administratorrechten)"
if errorlevel 2 goto :firewall_ready
powershell -NoProfile -Command "Start-Process powershell -Verb RunAs -Wait -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-File','\"%~dp0tools\netzwerk-freigeben.ps1\"','-Port','%PNP_ENGINE_PORT%'"
:firewall_ready

echo.
echo Baue Server und Web-App ...
call pnpm run build
if errorlevel 1 goto :failed

echo.
echo Starte den Server auf Port %PNP_ENGINE_PORT% ...
echo Die Adressen fuer Spielleitung, Spieler und Leinwand sowie die
echo Spielleiter-PIN erscheinen gleich in diesem Fenster.
echo.
echo Fragt die Windows-Firewall nach, den Zugriff im PRIVATEN Netzwerk erlauben.
echo Beenden mit Strg+C.
echo.

call pnpm --filter @pnp-engine/server run start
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

:pnpm_missing
echo pnpm konnte nicht bereitgestellt werden. Alternativ einmalig "npm install -g pnpm@10" ausfuehren.
goto :failed

:failed
echo.
echo Quickstart konnte nicht abgeschlossen werden.
pause
exit /b 1
