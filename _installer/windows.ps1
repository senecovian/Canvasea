param(
  [ValidateSet('new', 'existing', 'remove')][string]$Mode,
  [ValidateSet('latest', 'esr')][string]$Channel,
  [string]$FirefoxDir,
  [ValidateSet('add', 'clear')][string]$Elevated
)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$repo = Split-Path $PSScriptRoot -Parent
$dest = Join-Path $env:LOCALAPPDATA 'Canvasea'
$app = Join-Path $dest 'firefox'
$marker = Join-Path $dest 'channel'
$applied = Join-Path $dest 'applied.txt'
$added = 'canvasea', 'canvasea.new', 'canvasea.cfg', 'defaults\pref\canvasea-autoconfig.js', 'browser\.purgecaches'
$shortcuts = [Environment]::GetFolderPath('Programs'), [Environment]::GetFolderPath('Desktop') |
  ForEach-Object { Join-Path $_ 'Canvasea.lnk' }

function Read-Choice($question, $options) {
  Write-Host "`n$question"
  for ($i = 0; $i -lt $options.Count; $i++) { Write-Host "  $($i + 1)) $($options[$i])" }
  do { $answer = "$(Read-Host 'Type a number and press Enter')".Trim() }
  until ($answer -match '^[1-9]$' -and [int]$answer -le $options.Count)
  [int]$answer
}

function Test-Firefox($dir) { $dir -and (Test-Path (Join-Path $dir 'omni.ja')) }

function Clear-Canvasea($dir) {
  if (-not (Test-Firefox $dir)) { return }
  foreach ($name in $added) {
    $path = Join-Path $dir $name
    if (Test-Path $path) { Remove-Item -Recurse -Force $path }
  }
}

function Add-Canvasea($dir) {
  Clear-Canvasea $dir
  $source = Join-Path $repo 'src'
  foreach ($file in Get-ChildItem $source -Recurse -File) {
    $name = $file.FullName.Substring($source.Length + 1)
    if ($name -like 'test\*' -or ($name -notmatch '\.(mjs|css|svg)$' -and $name -ne 'canvasea.js')) { continue }
    $target = Join-Path "$dir\canvasea" $name
    New-Item -ItemType Directory -Force (Split-Path $target) | Out-Null
    Copy-Item $file.FullName $target
  }
  Set-Content "$dir\canvasea\chrome.manifest" 'content canvasea ./' -Encoding ascii
  New-Item -ItemType Directory -Force "$dir\defaults\pref" | Out-Null
  Copy-Item "$repo\loader\canvasea.cfg" $dir
  Copy-Item "$repo\loader\autoconfig.js" "$dir\defaults\pref\canvasea-autoconfig.js"
  Set-Content "$dir\browser\.purgecaches" '' -Encoding ascii
}

function Test-Writable($dir) {
  try {
    $probe = Join-Path $dir "canvasea-probe-$(Get-Random)"
    [IO.File]::WriteAllText($probe, '')
    Remove-Item $probe
    $true
  } catch { $false }
}

function Invoke-OnFirefox($task, $dir) {
  if (Test-Writable $dir) {
    if ($task -eq 'add') { Add-Canvasea $dir } else { Clear-Canvasea $dir }
    return
  }
  Write-Host 'Windows will ask for permission to change that Firefox.'
  $arguments = "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`" -Elevated $task -FirefoxDir `"$dir`""
  $process = Start-Process powershell -Verb RunAs -ArgumentList $arguments -Wait -PassThru
  if ($process.ExitCode -ne 0) { throw 'Changing that Firefox failed.' }
}

function Find-Firefox {
  $found = @(foreach ($hive in 'HKCU:', 'HKLM:') {
      $key = "$hive\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\firefox.exe"
      if (Test-Path $key) { Split-Path ((Get-Item $key).GetValue('')) }
    })
  $found += "$env:ProgramFiles\Mozilla Firefox", "${env:ProgramFiles(x86)}\Mozilla Firefox", "$env:LOCALAPPDATA\Mozilla Firefox"
  $found | Where-Object { $_ -ne $app -and (Test-Firefox $_) } | Select-Object -First 1
}

function Get-Running {
  Get-Process firefox -ErrorAction SilentlyContinue | Where-Object { $_.Path -like "$app\*" }
}

function Assert-Closed {
  while (Get-Running) {
    if ((Read-Choice 'Canvasea is still running.' 'I closed it, continue', 'Close it for me') -eq 2) {
      Get-Running | Stop-Process -Force -ErrorAction SilentlyContinue
      Start-Sleep -Seconds 1
    }
  }
}

function Get-Firefox {
  $product = @{ latest = 'firefox-latest-ssl'; esr = 'firefox-esr-latest-ssl' }[$Channel]
  $temp = Join-Path $env:TEMP "canvasea-$(Get-Random)"
  New-Item -ItemType Directory -Force $temp | Out-Null
  try {
    Write-Host 'Downloading Firefox from Mozilla...'
    $setup = Join-Path $temp 'firefox-setup.exe'
    $download = Invoke-WebRequest "https://download.mozilla.org/?product=$product&os=win64&lang=en-US" -OutFile $setup -UseBasicParsing -PassThru
    Write-Host 'Checking the download...'
    $signature = Get-AuthenticodeSignature $setup
    if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'O=Mozilla Corporation') {
      throw 'The download is not signed by Mozilla.'
    }
    $source = [Uri]::UnescapeDataString($download.BaseResponse.ResponseUri.AbsolutePath)
    if ($source -notmatch '^/pub/firefox/releases/([^/]+)/(.+)$') { throw 'Unknown Firefox download address.' }
    $version, $file = $Matches[1], $Matches[2]
    $sums = Join-Path $temp 'SHA256SUMS'
    Invoke-WebRequest "https://archive.mozilla.org/pub/firefox/releases/$version/SHA256SUMS" -OutFile $sums -UseBasicParsing
    $line = Get-Content $sums | Where-Object { $_.EndsWith("  $file") } | Select-Object -First 1
    if (-not $line -or (Get-FileHash $setup -Algorithm SHA256).Hash -ne ($line -split ' ')[0]) {
      throw "The download does not match Mozilla's checksum."
    }
    Write-Host 'Unpacking...'
    Start-Process $setup -ArgumentList "/ExtractDir=$temp\out" -Wait
    if (-not (Test-Path "$temp\out\core\firefox.exe")) { throw 'Unpacking Firefox failed.' }
    New-Item -ItemType Directory -Force $dest | Out-Null
    if (Test-Path $app) { Remove-Item -Recurse -Force $app }
    Move-Item "$temp\out\core" $app
    Set-Content $marker $Channel -Encoding ascii
  } finally {
    Remove-Item -Recurse -Force $temp -ErrorAction SilentlyContinue
  }
}

function Install-Copy {
  Assert-Closed
  if (-not (Test-Firefox $app) -or -not (Test-Path $marker) -or (Get-Content $marker) -ne $Channel) { Get-Firefox }
  Add-Canvasea $app
  $icons = "$app\browser\chrome\icons\default"
  New-Item -ItemType Directory -Force $icons | Out-Null
  Copy-Item "$PSScriptRoot\canvasea.ico" "$icons\main-window.ico" -Force
  Copy-Item "$PSScriptRoot\canvasea.ico" "$dest\Canvasea.ico" -Force
  $profileDir = Join-Path $dest $(if ($Channel -eq 'esr') { 'Profile-esr' } else { 'Profile' })
  $shell = New-Object -ComObject WScript.Shell
  foreach ($path in $shortcuts) {
    $link = $shell.CreateShortcut($path)
    $link.TargetPath = "$app\firefox.exe"
    $link.Arguments = "-profile `"$profileDir`""
    $link.WorkingDirectory = $app
    $link.IconLocation = "$dest\Canvasea.ico"
    $link.Save()
  }
  Write-Host 'Done. Open Canvasea from the desktop or Start menu.'
}

function Add-ToExisting {
  $dir = $FirefoxDir
  if (-not $dir) { $dir = Find-Firefox }
  if (-not $dir) { $dir = Read-Host 'Firefox was not found. Enter the folder that holds firefox.exe' }
  $dir = "$dir".Trim('"').TrimEnd('\')
  if (-not (Test-Firefox $dir)) { throw "No Firefox in $dir. The Microsoft Store version cannot be changed." }
  $other = Get-ChildItem "$dir\defaults\pref\*.js" -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -ne 'canvasea-autoconfig.js' -and (Select-String -Path $_.FullName -Pattern 'general\.config\.filename' -Quiet) }
  if ($other) { throw "That Firefox already loads another startup configuration ($($other[0].Name)). Use the separate copy." }
  Invoke-OnFirefox add $dir
  New-Item -ItemType Directory -Force $dest | Out-Null
  if (-not (Test-Path $applied) -or (Get-Content $applied) -notcontains $dir) { Add-Content $applied $dir }
  Write-Host "Done. Restart Firefox. Canvasea was added to $dir."
}

function Remove-All {
  $targets = @()
  if (Test-Path $applied) { $targets += Get-Content $applied }
  $targets += $FirefoxDir, (Find-Firefox)
  foreach ($dir in $targets | Select-Object -Unique) {
    if ($dir -and (Test-Path (Join-Path $dir 'canvasea.cfg'))) {
      Invoke-OnFirefox clear $dir
      Write-Host "Removed from $dir. Restart Firefox."
    }
  }
  Assert-Closed
  foreach ($path in @($app, $marker, $applied, "$dest\Canvasea.ico", "$dest\Uninstall.exe") + $shortcuts) {
    if (Test-Path $path) { Remove-Item -Recurse -Force $path }
  }
  Remove-Item 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Canvasea' -ErrorAction SilentlyContinue
  $profiles = Get-ChildItem $dest -Directory -Filter 'Profile*' -ErrorAction SilentlyContinue
  if ($profiles -and (Read-Choice 'Your Canvasea bookmarks, history and passwords:' 'Keep them', 'Delete them') -eq 2) {
    $profiles | Remove-Item -Recurse -Force
  }
  Write-Host 'Canvasea removed.'
}

trap {
  Write-Host $_.Exception.Message -ForegroundColor Red
  exit 1
}

if ($Elevated) {
  try {
    if ($Elevated -eq 'add') { Add-Canvasea $FirefoxDir } else { Clear-Canvasea $FirefoxDir }
    exit 0
  } catch {
    Write-Host $_
    exit 1
  }
}

if (-not $Mode) {
  $picked = Read-Choice 'Canvasea' 'Install a separate copy of Firefox with Canvasea (recommended)', 'Add Canvasea to the Firefox you already have', 'Remove Canvasea'
  $Mode = ('new', 'existing', 'remove')[$picked - 1]
  if ($Mode -eq 'existing' -and (Read-Choice 'This changes every profile of that Firefox.' 'Continue', 'Cancel') -ne 1) { exit 0 }
}
if ($Mode -eq 'new' -and -not $Channel) {
  $picked = Read-Choice 'Which Firefox?' 'Latest (recommended)', 'ESR (changes less often)'
  $Channel = ('latest', 'esr')[$picked - 1]
}
switch ($Mode) {
  'new' { Install-Copy }
  'existing' { Add-ToExisting }
  'remove' { Remove-All }
}
