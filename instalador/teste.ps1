# Teste no Windows de verdade: instala, abre, atualiza, recusa pacote ruim, pausa e desinstala.
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'; . (Join-Path $PSScriptRoot 'comum.ps1')
New-Item -ItemType Directory -Force prova | Out-Null; $falhas = 0
function Confere($n, $ok) { if ($ok) { Write-Host "OK    $n" } else { Write-Host "FALHA $n"; $script:falhas++ } }
function Espera($s, $f) { for ($i = 0; $i -lt $s; $i += 3) { if (& $f) { return $true }; Start-Sleep 3 }; $false }
$log = { $f = Get-ChildItem $env:LOCALAPPDATA, $Dados -Recurse -Filter 'Seelen UI.log' -ErrorAction SilentlyContinue | Select-Object -First 1; if ($f) { $f.FullName } }
$p = Start-Process (Resolve-Path dist/Instalar-Nosso-Visual.exe) -ArgumentList '/S' -Wait -PassThru
Confere "instalador termina bem ($($p.ExitCode))" ($p.ExitCode -eq 0); if (Test-Path "$Casa\registro.txt") { Get-Content "$Casa\registro.txt" }
Write-Host "em: $(Acha-Seelen)"; Confere 'Seelen instalado' ([bool](Acha-Seelen)); Confere 'widgets no lugar' ((Test-Path "$Dados\widgets\notch\voz\modelo-pt.0") -and (Le-Versao).v); Confere 'tarefa criada' ([bool](Get-ScheduledTask $Nome -ErrorAction SilentlyContinue))
Confere 'Seelen abriu' (Espera 60 { Roda-Seelen })
$l = $null; $null = Espera 60 { $script:l = & $log; [bool]$script:l }; Write-Host "registro: $l"
$pronto = Espera 90 { $l -and (Get-Content $l -Raw) -match '@velozo/notch\] status changed to: Ready' }
if ($l) { Get-Content $l | Select-String 'velozo|ERROR' | Select-Object -Last 25 | ForEach-Object { Write-Host "registro> $_" } }
if (-not $pronto) { Write-Host 'AVISO: o notch nao apareceu nesta maquina de teste (pode nao haver area de trabalho)' } else { Write-Host 'OK    notch pronto' }
$s = Get-Content "$Dados\settings.json" -Raw | ConvertFrom-Json; Confere 'tema ligado' (@($s.activeThemes) -contains '@velozo/vidro'); Confere 'notch ligado' ($s.byWidget.'@velozo/notch'.enabled)
try { Add-Type -AssemblyName System.Windows.Forms, System.Drawing; Start-Sleep 15; $b = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $i = New-Object Drawing.Bitmap $b.Width, $b.Height; [Drawing.Graphics]::FromImage($i).CopyFromScreen(0, 0, 0, 0, $i.Size); $i.Save("$PWD\prova\tela.png"); $m = New-Object Drawing.Bitmap $i, ([int]($b.Width * 0.8)), ([int]($b.Height * 0.8)); $ms = New-Object IO.MemoryStream; $m.Save($ms, [Drawing.Imaging.ImageFormat]::Jpeg); $t64 = [Convert]::ToBase64String($ms.ToArray()); for ($k = 0; $k -lt $t64.Length; $k += 900) { Write-Host "tela> $($t64.Substring($k, [Math]::Min(900, $t64.Length - $k)))" } } catch { Write-Host "sem foto: $_" }
# versao nova, servida daqui
$w = "$env:RUNNER_TEMP\canal"; New-Item -ItemType Directory -Force $w, "$w\p" | Out-Null; Expand-Archive dist/pacote.zip "$w\p" -Force
Set-Content "$w\p\pacote\widgets\painel\versao.json" '{"v":"9.9.9","novidades":["Teste"]}' -Encoding ascii; Compress-Archive "$w\p\*" "$w\pacote.zip" -Force; Remove-Item "$w\p" -Recurse -Force
function Anuncia($v, $h) { Set-Content "$w\versao.json" "{`"v`":`"$v`",`"sha256`":`"$h`"}" -Encoding ascii }
$srv = Start-Process python -ArgumentList '-m http.server 8765 --bind 127.0.0.1' -WorkingDirectory $w -PassThru -WindowStyle Hidden; Start-Sleep 3
function Roda { $x = Start-Process powershell -ArgumentList "-NoProfile -ExecutionPolicy RemoteSigned -File `"$Casa\atualiza.ps1`" $args -Base http://127.0.0.1:8765" -Wait -PassThru -NoNewWindow; $x.ExitCode }
$h = (Get-FileHash "$w\pacote.zip").Hash; $v0 = (Le-Versao).v
Anuncia '9.9.9' ('0' * 64); $r = Roda '-Agora'; Confere "pacote que nao confere e recusado ($r)" ($r -ne 0 -and (Le-Versao).v -eq $v0)
Anuncia '9.9.9' $h; $r = Roda '-Agora'; Confere "atualiza ($r)" ($r -eq 0 -and (Le-Versao).v -eq '9.9.9'); Confere 'Seelen segue aberto' (Espera 40 { Roda-Seelen })
$f = "$Dados\settings.json"; $s = Get-Content $f -Raw | ConvertFrom-Json; Poe $s.byWidget.'@velozo/notch' 'atualizar' $false; [IO.File]::WriteAllText($f, ($s | ConvertTo-Json -Depth 100)); Confere 'le a pausa' (-not (Atualiza-Sozinho))
Get-Content "$Casa\registro.txt"; Copy-Item "$Casa\registro.txt" prova; if ($l) { Copy-Item $l prova }
Start-Process "$Casa\Desinstalar.exe" -ArgumentList '/S' -Wait; Confere 'desinstala' (Espera 60 { -not (Test-Path "$Dados\widgets\notch") -and -not (Get-ScheduledTask $Nome -ErrorAction SilentlyContinue) })
Stop-Process $srv -Force -ErrorAction SilentlyContinue; if ($falhas) { exit 1 }; exit 0
