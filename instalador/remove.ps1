# Tira os widgets, o tema e a tarefa de atualizacao. O Seelen fica: desinstale pelo Windows, se quiser.
$ErrorActionPreference = 'Continue'; . (Join-Path $PSScriptRoot 'comum.ps1')
Unregister-ScheduledTask -TaskName $Nome -Confirm:$false -ErrorAction SilentlyContinue
$aberto = Roda-Seelen; Para-Seelen
foreach ($p in $Partes) { Remove-Item (Join-Path $Dados $p) -Recurse -Force -ErrorAction SilentlyContinue }
Remove-Item (Join-Path $Dados 'nosso-setup') -Recurse -Force -ErrorAction SilentlyContinue
$f = Join-Path $Dados 'settings.json'
if (Test-Path $f) { try { $s = Get-Content $f -Raw -Encoding UTF8 | ConvertFrom-Json
  foreach ($w in '@velozo/notch', '@velozo/painel') { $s.byWidget.PSObject.Properties.Remove($w) }
  if ($s.byWidget.PSObject.Properties['@seelen/fancy-toolbar']) { $s.byWidget.'@seelen/fancy-toolbar'.enabled = $true }
  $s.activeThemes = @($s.activeThemes | Where-Object { $_ -ne '@velozo/vidro' })
  [IO.File]::WriteAllText($f, ($s | ConvertTo-Json -Depth 100), (New-Object Text.UTF8Encoding $false)) } catch {} }
Remove-Item "$f.antes-do-nosso-visual" -Force -ErrorAction SilentlyContinue
if ($aberto) { Abre-Seelen }
