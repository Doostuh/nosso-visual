# Poe um texto pronto na area de transferencia do Windows e termina.
param([Parameter(Mandatory=$true)][ValidatePattern('^[A-Za-z0-9+/=]+$')][string]$Texto)
$ErrorActionPreference = 'Stop'
$t = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($Texto))
for ($i = 0; $i -lt 6; $i++) { try { Set-Clipboard -Value $t; exit 0 } catch { Start-Sleep -Milliseconds 150 } }
exit 1
