$VersaoSeelen = '2.9.0'
$Repo = 'Doostuh/nosso-visual'
$Dados = Join-Path $env:APPDATA 'com.seelen.seelen-ui'
$Casa = Join-Path $env:LOCALAPPDATA 'NossoVisual'
$Nome = 'Nosso Visual - atualizar'
function Passo($t) { [Console]::Out.WriteLine($t) }
function Anota($t) {
  New-Item -ItemType Directory -Force $Casa | Out-Null; $f = Join-Path $Casa 'registro.txt'
  if ((Test-Path $f) -and (Get-Item $f).Length -gt 200kb) { Get-Content $f -Tail 200 | Set-Content "$f.novo" -Encoding UTF8; Move-Item "$f.novo" $f -Force }
  Add-Content $f "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $t" -Encoding UTF8
}
function Baixa($url, $para) { Invoke-WebRequest -Uri $url -OutFile $para -UseBasicParsing -TimeoutSec 600 }
function Acha-Seelen {
  $l = @((Join-Path $env:ProgramFiles 'Seelen\Seelen UI\seelen-ui.exe'), (Join-Path $env:ProgramFiles 'Seelen UI\seelen-ui.exe'), (Join-Path $env:LOCALAPPDATA 'Seelen UI\seelen-ui.exe'))
  foreach ($r in 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*') {
    Get-ItemProperty $r -ErrorAction SilentlyContinue | Where-Object { $_.PSObject.Properties['DisplayName'] -and $_.DisplayName -like 'Seelen UI*' -and $_.PSObject.Properties['InstallLocation'] } | ForEach-Object { $l += Join-Path ([string]$_.InstallLocation).Trim('"') 'seelen-ui.exe' }
  }
  $a = $l | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1; if ($a) { return $a }
  $loja = Get-AppxPackage -Name '*SeelenUI*' -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($loja) { return "loja:$($loja.PackageFamilyName)" }
}
function Roda-Seelen { @(Get-Process 'seelen-ui' -ErrorAction SilentlyContinue).Count -gt 0 }
function Para-Seelen { Get-Process 'seelen-ui' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue; Start-Sleep -Milliseconds 800 }
function Abre-Seelen {
  for ($i = 0; $i -lt 6; $i++) { if (Roda-Seelen) { return }; Start-Sleep 1 }  # o servico do Seelen costuma reabrir sozinho
  $exe = Acha-Seelen; if (-not $exe) { return }
  if ($exe -like 'loja:*') { $id = (Get-StartApps | Where-Object { $_.AppID -like "$($exe.Substring(5))!*" } | Select-Object -First 1).AppID; if ($id) { Start-Process 'explorer.exe' "shell:AppsFolder\$id" } }
  else { Start-Process 'explorer.exe' "`"$exe`"" }  # pelo explorer, para nao herdar permissao elevada
}
function Copia-Diferentes($de, $para) {
  $n = 0; foreach ($r in Get-ChildItem -LiteralPath $de -Recurse -File -Name) {  # caminhos relativos: o Windows pode abreviar os completos
    $o = Join-Path $de $r; $d = Join-Path $para $r
    if ((Test-Path -LiteralPath $d) -and (Get-FileHash -LiteralPath $d).Hash -eq (Get-FileHash -LiteralPath $o).Hash) { continue }
    New-Item -ItemType Directory -Force (Split-Path $d) | Out-Null; Copy-Item -LiteralPath $o $d -Force; $n++
  }; $n
}
$Partes = 'widgets/notch', 'widgets/painel', 'themes/vidro'
function Copia-Pacote($de) {
  if (-not (Test-Path (Join-Path $de 'widgets/painel/versao.json'))) { throw 'O pacote esta incompleto.' }
  $n = 0; foreach ($p in $Partes) { $n += Copia-Diferentes (Join-Path $de $p) (Join-Path $Dados $p) }; if (-not (Test-Path (Join-Path $Dados "widgets/notch/index.js"))) { throw "Os widgets nao foram copiados." }; Anota "$n arquivos copiados"
}
function Copia-Programa($de) {
  New-Item -ItemType Directory -Force $Casa | Out-Null
  foreach ($f in 'comum.ps1', 'atualiza.ps1', 'remove.ps1') { $o = Join-Path $de $f; if ((Test-Path $o) -and ((Resolve-Path $o).Path -ne (Join-Path $Casa $f))) { Copy-Item $o (Join-Path $Casa $f) -Force } }
}
function Le-Versao { $f = Join-Path $Dados 'widgets/painel/versao.json'; if (Test-Path $f) { Get-Content $f -Raw -Encoding UTF8 | ConvertFrom-Json } }
function Poe($o, $k, $v) { if ($o.PSObject.Properties[$k]) { $o.$k = $v } else { $o | Add-Member -NotePropertyName $k -NotePropertyValue $v } }
# Liga os dois widgets e o tema. Nao mexe no que a pessoa ja tinha escolhido, e guarda uma copia antes.
function Prepara-Config {
  $f = Join-Path $Dados 'settings.json'
  if (Test-Path $f) { Copy-Item $f "$f.antes-do-nosso-visual" -Force; $s = Get-Content $f -Raw -Encoding UTF8 | ConvertFrom-Json } else { $s = [pscustomobject]@{} }
  if (-not $s.PSObject.Properties['byWidget']) { Poe $s 'byWidget' ([pscustomobject]@{}) }
  foreach ($w in '@velozo/notch', '@velozo/painel') { if (-not $s.byWidget.PSObject.Properties[$w]) { Poe $s.byWidget $w ([pscustomobject]@{ enabled = $true }) } else { Poe $s.byWidget.$w 'enabled' $true } }
  if (-not $s.byWidget.PSObject.Properties['@seelen/fancy-toolbar']) { Poe $s.byWidget '@seelen/fancy-toolbar' ([pscustomobject]@{ enabled = $false }) } elseif (-not (Test-Path (Join-Path $Casa 'registro.txt'))) { Poe $s.byWidget.'@seelen/fancy-toolbar' 'enabled' $false }
  $t = @(); if ($s.PSObject.Properties['activeThemes']) { $t = @($s.activeThemes) } else { $t = @('@default/theme') }
  if ($t -notcontains '@velozo/vidro') { $t += '@velozo/vidro' }; Poe $s 'activeThemes' $t
  $j = $s | ConvertTo-Json -Depth 100; $null = $j | ConvertFrom-Json
  New-Item -ItemType Directory -Force $Dados | Out-Null; [IO.File]::WriteAllText($f, $j, (New-Object Text.UTF8Encoding $false))
}
function Atualiza-Sozinho { $f = Join-Path $Dados 'settings.json'; if (-not (Test-Path $f)) { return $true }; $s = Get-Content $f -Raw -Encoding UTF8 | ConvertFrom-Json; try { $s.byWidget.'@velozo/notch'.atualizar -ne $false } catch { $true } }
function Cria-Tarefa {
  $a = New-ScheduledTaskAction -Execute 'conhost.exe' -Argument "--headless powershell.exe -NoProfile -NonInteractive -ExecutionPolicy RemoteSigned -File `"$(Join-Path $Casa 'atualiza.ps1')`""
  $g = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(20) -RepetitionInterval (New-TimeSpan -Minutes 30)
  $c = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 20) -MultipleInstances IgnoreNew
  $u = New-ScheduledTaskPrincipal -UserId ([Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive -RunLevel Limited
  Register-ScheduledTask -TaskName $Nome -Action $a -Trigger $g -Settings $c -Principal $u -Description 'Busca as novidades do Nosso Visual quando o computador esta parado.' -Force | Out-Null
}
