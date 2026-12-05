# PNP Engine - Netzwerkfreigabe fuer Windows
# Erlaubt Geraeten im eigenen Netz (Handys im WLAN) den Zugriff auf den Spielserver.
# Wird von netzwerk-freigeben.bat mit Administratorrechten gestartet.
# Hinweis: Datei bewusst nur ASCII (Windows PowerShell 5.1 liest sie sonst falsch).
param([int]$Port = 3000)

$ErrorActionPreference = 'Continue'
Write-Host ''
Write-Host 'PNP Engine - Netzwerkfreigabe' -ForegroundColor Yellow
Write-Host ''

# 1) Sperrregeln fuer node.exe entfernen. Windows legt sie an, wenn die
#    Firewall-Abfrage beim ersten Start abgebrochen oder nur teilweise
#    bestaetigt wurde. Sperrregeln haben Vorrang vor Freigaben.
$blocked = Get-NetFirewallApplicationFilter -ErrorAction SilentlyContinue |
  Where-Object { $_.Program -like '*\node.exe' } |
  Get-NetFirewallRule -ErrorAction SilentlyContinue |
  Where-Object { $_.Direction -eq 'Inbound' -and $_.Action -eq 'Block' }
if ($blocked) {
  foreach ($rule in $blocked) {
    Write-Host ('Entferne Sperrregel: {0} ({1})' -f $rule.DisplayName, $rule.Profile)
    Remove-NetFirewallRule -Name $rule.Name
  }
} else {
  Write-Host 'Keine Sperrregeln fuer Node.js gefunden.'
}

# 2) Freigabe fuer den Spielport - nur aus dem lokalen Netz.
Get-NetFirewallRule -DisplayName 'PNP Engine' -ErrorAction SilentlyContinue | Remove-NetFirewallRule
New-NetFirewallRule -DisplayName 'PNP Engine' -Direction Inbound -Protocol TCP -LocalPort $Port `
  -Action Allow -Profile Any -RemoteAddress LocalSubnet `
  -Description 'Pen-and-Paper-Spielserver (pnp_engine), nur lokales Netz' | Out-Null
Write-Host ('Freigabe angelegt: TCP-Port {0}, nur Geraete im lokalen Netz.' -f $Port) -ForegroundColor Green

# 3) Netzwerkprofil anzeigen.
Write-Host ''
Get-NetConnectionProfile | ForEach-Object {
  Write-Host ('Netzwerk "{0}" ({1}): Profil {2}' -f $_.Name, $_.InterfaceAlias, $_.NetworkCategory)
  if ($_.NetworkCategory -eq 'Public') {
    Write-Host '  Hinweis: Dieses Netz ist als "Oeffentlich" eingestuft. Die Freigabe gilt trotzdem;' -ForegroundColor DarkYellow
    Write-Host '  fuer das eigene WLAN passt "Privat" besser (Einstellungen > Netzwerk und Internet).' -ForegroundColor DarkYellow
  }
}
Write-Host ''
Write-Host 'Fertig. Starte jetzt quickstart.bat (bzw. den Server) und teste am Handy.'
Read-Host 'Enter druecken zum Schliessen'
