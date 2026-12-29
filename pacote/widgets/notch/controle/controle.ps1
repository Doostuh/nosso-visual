# Mao da assistente: age so na janela de navegador indicada, uma acao por vez, e termina.
param(
  [Parameter(Mandatory=$true)][ValidatePattern('^[a-z0-9]{8,40}$')][string]$Id,
  [Parameter(Mandatory=$true)][ValidateSet('foto','ler','clicar','digitar','rolar','tecla')][string]$Acao,
  [Parameter(Mandatory=$true)][long]$Janela,
  [long]$Processo = 0,
  [ValidatePattern('^[A-Za-z0-9+/=]*$')][string]$Titulo = '',
  [ValidateRange(0,1000)][int]$X = 500,
  [ValidateRange(0,1000)][int]$Y = 500,
  [ValidatePattern('^[A-Za-z0-9+/=]*$')][string]$Texto = ''
)
$ErrorActionPreference = 'Stop'
$pasta = Join-Path $env:APPDATA 'com.seelen.seelen-ui\nosso-setup'
New-Item -ItemType Directory -Force -Path $pasta | Out-Null
Get-ChildItem $pasta -File | Where-Object { $_.Name -match '^c-[a-z0-9]+\.(json|jpg|png|tmp)$' -and $_.LastWriteTime -lt (Get-Date).AddMinutes(-1) } | Remove-Item -Force -ErrorAction SilentlyContinue
$base = Join-Path $pasta "c-$Id"
function De64($s) { [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($s)) }
$r = @{ ok = $false; erro = '' }
try {
  $fonte = @'
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
public static class Mao {
  [StructLayout(LayoutKind.Sequential)] struct R { public int L, T, Ri, B; }
  [StructLayout(LayoutKind.Sequential)] struct P { public int X, Y; }
  [StructLayout(LayoutKind.Sequential)] struct MI { public int dx, dy; public uint data, flags, time; public IntPtr extra; }
  [StructLayout(LayoutKind.Sequential)] struct KI { public ushort vk, scan; public uint flags, time; public IntPtr extra; }
  [StructLayout(LayoutKind.Explicit)] struct U { [FieldOffset(0)] public MI mi; [FieldOffset(0)] public KI ki; }
  [StructLayout(LayoutKind.Sequential)] struct I { public uint type; public U u; }
  [DllImport("user32.dll")] static extern IntPtr SetThreadDpiAwarenessContext(IntPtr c);
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out R r);
  [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h, int a, out R r, int n);
  [DllImport("user32.dll")] static extern bool PrintWindow(IntPtr h, IntPtr dc, uint f);
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(P p);
  [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr h, uint f);
  [DllImport("user32.dll")] static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] static extern bool GetCursorPos(out P p);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll", SetLastError = true)] static extern uint SendInput(uint n, I[] i, int s);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  static void Dpi() { SetThreadDpiAwarenessContext(new IntPtr(-4)); }
  static void Manda(params I[] l) { if (SendInput((uint)l.Length, l, Marshal.SizeOf(typeof(I))) != l.Length) throw new Exception("o Windows recusou o comando"); }
  static I Tec(ushort vk, ushort scan, uint f) { I i = new I(); i.type = 1; i.u.ki.vk = vk; i.u.ki.scan = scan; i.u.ki.flags = f; return i; }
  static I Rato(uint f, int d) { I i = new I(); i.type = 0; i.u.mi.flags = f; i.u.mi.data = unchecked((uint)d); return i; }
  static R Quadro(IntPtr h) { R r; if (DwmGetWindowAttribute(h, 9, out r, Marshal.SizeOf(typeof(R))) != 0) GetWindowRect(h, out r); return r; }
  public static uint Processo(IntPtr h) { uint p; GetWindowThreadProcessId(h, out p); return p; }
  public static string Titulo(IntPtr h) { StringBuilder s = new StringBuilder(1024); GetWindowText(h, s, 1024); return s.ToString(); }
  public static void Mostra(IntPtr h) { Dpi(); Frente(h); }
  public static string Area(IntPtr h) { Dpi(); R q = Quadro(h); return q.L + " " + q.T + " " + (q.Ri - q.L) + " " + (q.B - q.T); }
  static void Frente(IntPtr h) {
    if (IsIconic(h)) throw new Exception("a janela esta minimizada");
    for (int k = 0; k < 6 && GetForegroundWindow() != h; k++) {
      if (k > 0) Manda(Tec(0x87, 0, 0), Tec(0x87, 0, 2));
      SetForegroundWindow(h); Thread.Sleep(120);
    }
    if (GetForegroundWindow() != h) throw new Exception("nao consegui trazer o navegador para a frente");
  }
  public static double Foto(IntPtr h, string arq, string lente, int maximo) {
    double k = 1.0;
    Dpi(); if (IsIconic(h)) throw new Exception("a janela esta minimizada");
    R t; GetWindowRect(h, out t); R q = Quadro(h);
    int w = q.Ri - q.L, a = q.B - q.T; if (w < 200 || a < 150) throw new Exception("janela pequena demais");
    using (Bitmap b = new Bitmap(t.Ri - t.L, t.B - t.T, PixelFormat.Format32bppRgb)) {
      using (Graphics g = Graphics.FromImage(b)) { IntPtr dc = g.GetHdc(); bool ok = PrintWindow(h, dc, 2); g.ReleaseHdc(dc); if (!ok) throw new Exception("nao consegui ver a janela"); }
      double e = Math.Min(1.0, 1920.0 / w); int nw = (int)(w * e), na = (int)(a * e);
      using (Bitmap s = new Bitmap(nw, na, PixelFormat.Format24bppRgb)) {
        using (Graphics g = Graphics.FromImage(s)) { g.InterpolationMode = InterpolationMode.HighQualityBicubic; g.DrawImage(b, new Rectangle(0, 0, nw, na), new Rectangle(q.L - t.L, q.T - t.T, w, a), GraphicsUnit.Pixel); }
        s.Save(arq, ImageFormat.Jpeg);
      }
      if (lente != "") {
        k = Math.Min(1.6, (double)maximo / Math.Max(w, a)); int lw = (int)(w * k), la = (int)(a * k);
        using (Bitmap s = new Bitmap(lw, la, PixelFormat.Format32bppRgb)) {
          using (Graphics g = Graphics.FromImage(s)) { g.InterpolationMode = InterpolationMode.HighQualityBicubic; g.DrawImage(b, new Rectangle(0, 0, lw, la), new Rectangle(q.L - t.L, q.T - t.T, w, a), GraphicsUnit.Pixel); }
          s.Save(lente, ImageFormat.Png);
        }
      }
    }
    return k;
  }
  static P Ponto(IntPtr h, int x, int y) { R q = Quadro(h); P p = new P(); p.X = q.L + (int)((q.Ri - q.L) * (x / 1000.0)); p.Y = q.T + (int)((q.B - q.T) * (y / 1000.0)); return p; }
  static void Livre(IntPtr h, P p) { if (GetAncestor(WindowFromPoint(p), 2) != h) throw new Exception("tem outra janela na frente desse ponto"); }
  public static void Clicar(IntPtr h, int x, int y) {
    Dpi(); Frente(h); P p = Ponto(h, x, y); Livre(h, p); P antes; GetCursorPos(out antes);
    SetCursorPos(p.X, p.Y); Thread.Sleep(90); Manda(Rato(2, 0)); Thread.Sleep(40); Manda(Rato(4, 0)); Thread.Sleep(120); SetCursorPos(antes.X, antes.Y);
  }
  public static void Rolar(IntPtr h, bool desce) {
    Dpi(); Frente(h); P p = Ponto(h, 500, 600); Livre(h, p); P antes; GetCursorPos(out antes); SetCursorPos(p.X, p.Y); Thread.Sleep(60);
    for (int k = 0; k < 5; k++) { Manda(Rato(0x800, desce ? -120 : 120)); Thread.Sleep(35); } SetCursorPos(antes.X, antes.Y);
  }
  public static void Digitar(IntPtr h, string t) {
    Dpi(); Frente(h);
    foreach (char c in t) { if (GetForegroundWindow() != h) throw new Exception("o navegador saiu da frente"); if (c < 32) continue; Manda(Tec(0, c, 4), Tec(0, c, 6)); Thread.Sleep(8); }
  }
  public static void Tecla(IntPtr h, string t) {
    Dpi(); Frente(h);
    ushort v; bool alt = false;
    switch (t) { case "enter": v = 0x0D; break; case "espaco": v = 0x20; break; case "esc": v = 0x1B; break; case "tela_cheia": v = 0x46; break; case "voltar": v = 0x25; alt = true; break; default: throw new Exception("tecla desconhecida"); }
    if (alt) Manda(Tec(0x12, 0, 0), Tec(v, 0, 1), Tec(v, 0, 3), Tec(0x12, 0, 2)); else Manda(Tec(v, 0, 0), Tec(v, 0, 2));
  }
}
'@
  # guarda o codigo ja compilado, para as proximas vezes serem mais rapidas
  $marca = -join ([Security.Cryptography.SHA256]::Create().ComputeHash([Text.Encoding]::UTF8.GetBytes($fonte))[0..7] | ForEach-Object { $_.ToString('x2') })
  $dll = Join-Path $pasta "mao-$marca.dll"
  try {
    if (-not (Test-Path $dll)) { Get-ChildItem $pasta -Filter 'mao-*.dll' | Remove-Item -Force -ErrorAction SilentlyContinue; Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition $fonte -OutputAssembly $dll }
    Add-Type -AssemblyName System.Drawing; Add-Type -Path $dll
  } catch { Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition $fonte }
  $h = [IntPtr]$Janela
  $p = Get-Process -Id ([int][Mao]::Processo($h))
  if (@('chrome','msedge','firefox','brave','opera','vivaldi') -notcontains $p.ProcessName.ToLower()) { throw 'essa janela nao e um navegador' }
  if ($Processo -ne 0 -and $p.Id -ne $Processo) { throw 'a janela mudou de dono' }
  $agora = [Mao]::Titulo($h)
  if ($Acao -ne 'foto' -and $agora -ne (De64 $Titulo)) { throw 'a pagina mudou' }
  switch ($Acao) {
    'foto'    { [void][Mao]::Foto($h, "$base.jpg", '', 0) }
    'ler'     {
      # leitura do proprio Windows, neste computador: diz cada palavra e onde ela esta
      Add-Type -AssemblyName System.Runtime.WindowsRuntime
      $null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation.UniversalApiContract, ContentType = WindowsRuntime]
      $null = [Windows.Media.Ocr.OcrResult, Windows.Foundation.UniversalApiContract, ContentType = WindowsRuntime]
      $null = [Windows.Globalization.Language, Windows.Foundation.UniversalApiContract, ContentType = WindowsRuntime]
      $null = [Windows.Storage.StorageFile, Windows.Foundation.UniversalApiContract, ContentType = WindowsRuntime]
      $null = [Windows.Storage.Streams.IRandomAccessStream, Windows.Foundation.UniversalApiContract, ContentType = WindowsRuntime]
      $null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Foundation.UniversalApiContract, ContentType = WindowsRuntime]
      $null = [Windows.Graphics.Imaging.SoftwareBitmap, Windows.Foundation.UniversalApiContract, ContentType = WindowsRuntime]
      $tarefa = @([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
      function Espera($op, $tipo) { $k = $tarefa.MakeGenericMethod($tipo).Invoke($null, @($op)); if (-not $k.Wait(12000)) { throw 'a leitura do Windows demorou demais' }; $k.Result }
      $motor = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage((New-Object Windows.Globalization.Language 'pt-BR'))
      if ($null -eq $motor) { $motor = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages() }
      if ($null -eq $motor) { throw 'o Windows esta sem o leitor de texto instalado' }
      [Mao]::Mostra($h); Start-Sleep -Milliseconds 150
      $k = [Mao]::Foto($h, "$base.jpg", "$base.png", [Math]::Min(6000, [int][Windows.Media.Ocr.OcrEngine]::MaxImageDimension))
      $arq = Espera ([Windows.Storage.StorageFile]::GetFileFromPathAsync("$base.png")) ([Windows.Storage.StorageFile])
      $fluxo = Espera ($arq.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
      $leitor = Espera ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($fluxo)) ([Windows.Graphics.Imaging.BitmapDecoder])
      $img = Espera ($leitor.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
      $lido = Espera ($motor.RecognizeAsync($img)) ([Windows.Media.Ocr.OcrResult])
      $n = 0; $lista = New-Object System.Collections.Generic.List[string]
      foreach ($lin in $lido.Lines) { foreach ($pa in $lin.Words) { $b = $pa.BoundingRect; $lista.Add(('{0} {1} {2} {3} {4} {5}' -f $n, [int]($b.X / $k), [int]($b.Y / $k), [int]($b.Width / $k), [int]($b.Height / $k), $pa.Text)) }; $n++ }
      $r.palavras = $lista.ToArray(); $r.area = [Mao]::Area($h); $r.idioma = [string]$motor.RecognizerLanguage.LanguageTag
      try { $fluxo.Dispose() } catch {}; Remove-Item "$base.png" -Force -ErrorAction SilentlyContinue
    }
    'clicar'  { [Mao]::Clicar($h, $X, $Y) }
    'rolar'   { [Mao]::Rolar($h, $Texto -eq '') }
    'digitar' { [Mao]::Digitar($h, (De64 $Texto)) }
    'tecla'   { [Mao]::Tecla($h, (De64 $Texto)) }
  }
  $r.ok = $true; $r.titulo = $agora
} catch { $e = $_.Exception; while ($e.InnerException) { $e = $e.InnerException }; $r.erro = $e.Message }
[IO.File]::WriteAllText("$base.tmp", ($r | ConvertTo-Json -Compress), (New-Object Text.UTF8Encoding $false))
Move-Item "$base.tmp" "$base.json" -Force
Start-Sleep -Seconds 10
Remove-Item "$base.json", "$base.jpg" -Force -ErrorAction SilentlyContinue
