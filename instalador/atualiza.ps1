# Busca a versao publicada e troca os arquivos com o computador parado. Se der errado, volta a anterior.
param([switch]$Agora, [string]$Base = '')
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
. (Join-Path $PSScriptRoot 'comum.ps1')
if (-not $Base) { $Base = "https://github.com/$Repo/releases/latest/download" }
Add-Type -Namespace NV -Name Win -MemberDefinition @'
[StructLayout(LayoutKind.Sequential)] public struct LII { public uint cbSize; public uint dwTime; }
[DllImport("user32.dll")] static extern bool GetLastInputInfo(ref LII p);
[DllImport("shell32.dll")] static extern int SHQueryUserNotificationState(out int s);
public static double Parado() { LII l = new LII(); l.cbSize = (uint)Marshal.SizeOf(l); GetLastInputInfo(ref l); return unchecked((uint)Environment.TickCount - l.dwTime) / 60000.0; }
public static bool Livre() { int s; return SHQueryUserNotificationState(out s) == 0 && s == 5; }
'@
$tmp = Join-Path $Casa 'baixado'; $volta = Join-Path $Casa 'anterior'
try {
  if (-not $Agora -and -not (Atualiza-Sozinho)) { exit 0 }
  New-Item -ItemType Directory -Force $Casa | Out-Null
  $info = Join-Path $Casa 'versao-nova.json'; Baixa "$Base/versao.json" $info
  $n = Get-Content $info -Raw -Encoding UTF8 | ConvertFrom-Json; $a = Le-Versao
  if (-not $n.v -or -not $n.sha256) { throw 'aviso de versao invalido' }
  if ($a -and $a.v -eq $n.v) { exit 0 }
  $ruim = Join-Path $Casa 'recusada.txt'; if (-not $Agora -and (Test-Path $ruim) -and (Get-Content $ruim -Raw).Trim() -eq $n.v) { exit 0 }
  $zip = Join-Path $Casa 'pacote.zip'
  if (-not (Test-Path $zip) -or (Get-FileHash $zip -Algorithm SHA256).Hash -ne $n.sha256) { Baixa "$Base/pacote.zip" $zip }
  if ((Get-FileHash $zip -Algorithm SHA256).Hash -ne $n.sha256) { Remove-Item $zip -Force; throw 'o pacote baixado nao confere' }
  if (-not $Agora -and ([NV.Win]::Parado() -lt 4 -or -not [NV.Win]::Livre())) { exit 0 }
  if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }; Expand-Archive $zip $tmp -Force
  if (Test-Path $volta) { Remove-Item $volta -Recurse -Force }
  foreach ($p in $Partes) { $o = Join-Path $Dados $p; if (Test-Path $o) { $d = Join-Path $volta $p; New-Item -ItemType Directory -Force (Split-Path $d) | Out-Null; Copy-Item $o $d -Recurse -Force } }
  $aberto = Roda-Seelen; Para-Seelen
  try { Copia-Pacote (Join-Path $tmp 'pacote'); Para-Seelen; if ($aberto) { Abre-Seelen; Start-Sleep 25; if (-not (Roda-Seelen)) { throw 'o Seelen nao abriu' } } }
  catch { $m = $_.Exception.Message; Para-Seelen; if (Test-Path $volta) { Copia-Pacote $volta }; if ($aberto) { Abre-Seelen }; Set-Content $ruim $n.v; throw "voltei a versao anterior: $m" }
  Copia-Programa $tmp; Remove-Item $tmp -Recurse -Force; Remove-Item $zip -Force
  Anota "atualizado de $($a.v) para $($n.v)"
} catch { Anota "atualizacao: $($_.Exception.Message)"; if ($Agora) { [Console]::Out.WriteLine("ERRO: $($_.Exception.Message)") }; exit 1 }
