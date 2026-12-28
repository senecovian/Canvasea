param([int]$Seconds = 20)
$root = Split-Path $PSScriptRoot
$bin = Join-Path $root 'engine\obj-canvasea\dist\bin'
$Out = Join-Path $root 'shots'
$prof = Join-Path $env:TEMP "canvasea-smoke-$(Get-Random)"
New-Item -ItemType Directory -Force $prof, $Out | Out-Null
Add-Type -AssemblyName System.Drawing
Add-Type @'
using System; using System.Runtime.InteropServices;
public class Win {
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr dc, uint flags);
  [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
}
'@
[Win]::SetProcessDPIAware() | Out-Null
function Get-Ours { Get-Process firefox -ErrorAction SilentlyContinue | Where-Object { $_.Path -like "$bin\*" } }
if (Get-Ours) { 'a Canvasea instance is already running; aborting'; return }
'user_pref("widget.windows.window_occlusion_tracking.enabled", false);' | Set-Content "$prof\user.js" -Encoding ascii
Start-Process "$bin\firefox.exe" -ArgumentList '-no-remote', '-profile', "`"$prof`""
Start-Sleep -Seconds $Seconds
$w = Get-Ours | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1
if ($w) {
  "title: $($w.MainWindowTitle)"
  $r = New-Object Win+RECT; [Win]::GetWindowRect($w.MainWindowHandle, [ref]$r) | Out-Null
  $bmp = New-Object System.Drawing.Bitmap(($r.R - $r.L), ($r.B - $r.T))
  $g = [System.Drawing.Graphics]::FromImage($bmp); $dc = $g.GetHdc()
  [Win]::PrintWindow($w.MainWindowHandle, $dc, 2) | Out-Null
  $g.ReleaseHdc($dc); $g.Dispose(); $bmp.Save("$Out\launch.png"); $bmp.Dispose()
  $icon = [Win]::SendMessage($w.MainWindowHandle, 0x7F, [IntPtr]1, [IntPtr]0)
  if ($icon -ne [IntPtr]::Zero) { [System.Drawing.Icon]::FromHandle($icon).ToBitmap().Save("$Out\window-icon.png") }
} else { 'no window found' }
Get-Ours | Stop-Process -Force -Confirm:$false
Start-Sleep -Seconds 2
Remove-Item -Recurse -Force $prof -ErrorAction SilentlyContinue
