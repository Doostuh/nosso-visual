Unicode true
ManifestDPIAware true
!include "MUI2.nsh"
!ifndef VERSAO
  !define VERSAO "1.0.0"
!endif
Name "Nosso Visual"
OutFile "Instalar-Nosso-Visual.exe"
InstallDir "$LOCALAPPDATA\NossoVisual"
RequestExecutionLevel user
SetCompressor /SOLID lzma
VIProductVersion "${VERSAO}.0"
VIAddVersionKey "ProductName" "Nosso Visual"
VIAddVersionKey "FileDescription" "Instalador do Nosso Visual"
VIAddVersionKey "FileVersion" "${VERSAO}"
VIAddVersionKey "LegalCopyright" "AGPL-3.0"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Vamos instalar o Nosso Visual"
!define MUI_WELCOMEPAGE_TEXT "Ele coloca no Windows um painel com relógio, agenda, tarefas e treinos, e uma assistente no topo da tela.$\r$\n$\r$\nO que vai acontecer:$\r$\n$\r$\n•  O Seelen UI, programa gratuito que ele usa, será baixado e instalado. O Windows pede a sua permissão.$\r$\n$\r$\n•  Depois, um guia no topo da tela ajuda a ligar a agenda, as tarefas e a assistente.$\r$\n$\r$\n•  As atualizações entram sozinhas e vêm de quem preparou este programa para você. Essa pessoa não vê nada do seu computador, e você pode desligar isso no guia."
!define MUI_FINISHPAGE_TITLE "Pronto"
!define MUI_FINISHPAGE_TEXT "Olhe para o topo da tela: o guia abre em alguns segundos.$\r$\n$\r$\nSe o Seelen perguntar se o Notch pode alterar configurações, clique em Permitir. É assim que o guia guarda as suas escolhas."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "PortugueseBR"
!define DES "Software\Microsoft\Windows\CurrentVersion\Uninstall\NossoVisual"
Section
  StrCpy $1 "$WINDIR\Sysnative\WindowsPowerShell\v1.0\powershell.exe" ; 64 bits, visto de um instalador de 32
  IfFileExists "$1" +2
    StrCpy $1 "$SYSDIR\WindowsPowerShell\v1.0\powershell.exe"
  InitPluginsDir
  SetOutPath "$PLUGINSDIR\nv"
  File /r "saida\*.*"
  SetDetailsView show
  nsExec::ExecToLog '"$1" -NoProfile -NonInteractive -ExecutionPolicy RemoteSigned -File "$PLUGINSDIR\nv\instala.ps1" -Origem "$PLUGINSDIR\nv"'
  Pop $0
  SetOutPath "$TEMP"
  StrCmp $0 "0" certo
    MessageBox MB_ICONEXCLAMATION "A instalação não terminou. O motivo está na lista desta janela." /SD IDOK
    SetErrorLevel 2
    Abort "A instalação não terminou."
  certo:
  CreateDirectory "$INSTDIR"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  WriteRegStr HKCU "${DES}" "DisplayName" "Nosso Visual"
  WriteRegStr HKCU "${DES}" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
  WriteRegStr HKCU "${DES}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${DES}" "DisplayVersion" "${VERSAO}"
  WriteRegDWORD HKCU "${DES}" "NoModify" 1
  WriteRegDWORD HKCU "${DES}" "NoRepair" 1
SectionEnd
Section "Uninstall"
  StrCpy $1 "$WINDIR\Sysnative\WindowsPowerShell\v1.0\powershell.exe" ; 64 bits, visto de um instalador de 32
  IfFileExists "$1" +2
    StrCpy $1 "$SYSDIR\WindowsPowerShell\v1.0\powershell.exe"
  nsExec::ExecToLog '"$1" -NoProfile -NonInteractive -ExecutionPolicy RemoteSigned -File "$INSTDIR\remove.ps1"'
  Pop $0
  Delete "$INSTDIR\*.ps1"
  Delete "$INSTDIR\*.txt"
  Delete "$INSTDIR\*.json"
  Delete "$INSTDIR\pacote.zip"
  RMDir /r "$INSTDIR\anterior"
  RMDir /r "$INSTDIR\baixado"
  Delete "$INSTDIR\Desinstalar.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${DES}"
SectionEnd
