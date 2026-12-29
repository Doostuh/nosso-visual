# Instala ou atualiza os widgets. Roda como o proprio usuario, sem administrador.
param([string]$Origem = $PSScriptRoot, [switch]$SemSeelen, [switch]$SemTarefa)
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
. (Join-Path $PSScriptRoot 'comum.ps1')
try {
  Passo 'Procurando o Seelen UI'
  $exe = Acha-Seelen
  if (-not $exe -and -not $SemSeelen) {
    Passo 'Baixando o Seelen UI. Pode levar alguns minutos'
    $arq = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { 'arm64' } else { 'x64' }
    $inst = Join-Path $env:TEMP "seelen-$VersaoSeelen-setup.exe"
    Baixa "https://github.com/eythaann/Seelen-UI/releases/download/v$VersaoSeelen/Seelen.UI_${VersaoSeelen}_$arq-setup.exe" $inst
    $ass = Get-AuthenticodeSignature $inst
    if ($ass.Status -ne 'Valid') { throw "A assinatura do instalador do Seelen nao confere ($($ass.Status)). Nada foi instalado." }
    Passo 'Instalando o Seelen UI. O Windows vai pedir a sua permissao'
    $p = Start-Process $inst -ArgumentList '/S' -Verb RunAs -Wait -PassThru
    if ($p.ExitCode -ne 0) { throw "O instalador do Seelen terminou com o codigo $($p.ExitCode)." }
    Remove-Item $inst -Force -ErrorAction SilentlyContinue
    $exe = Acha-Seelen
    if (-not $exe) { throw 'O Seelen foi instalado, mas nao encontrei o programa.' }
  }
  Passo 'Copiando os widgets'
  Para-Seelen
  Copia-Pacote (Join-Path $Origem 'pacote')
  Prepara-Config
  Copia-Programa $Origem
  if (-not $SemTarefa) { Passo 'Ligando as atualizacoes'; Cria-Tarefa }
  if ($exe) { Passo 'Abrindo'; Abre-Seelen }
  Anota "instalado $((Le-Versao).v)"
  exit 0
} catch { Anota "erro na instalacao: $($_.Exception.Message)"; [Console]::Out.WriteLine("ERRO: $($_.Exception.Message)"); exit 1 }
