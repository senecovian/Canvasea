param(
  [ValidateSet('new', 'existing', 'remove', 'update', 'check')][string]$Mode,
  [ValidateSet('latest', 'esr')][string]$Channel,
  [string]$FirefoxDir,
  [ValidateSet('add', 'clear')][string]$Elevated,
  [string]$From,
  [switch]$Ui
)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

if ($Ui) { [Console]::OutputEncoding = New-Object Text.UTF8Encoding $false }

$repo = 'senecovian/Canvasfox'
$releaseKey = 'mU73nSwgcCKUR12EwZsM26XB7vOZtjascXkH5uWEAHJDOjq3LGbu6Es9+2wF3famVbGhrKHBdQtSqWbscHErq+Uzb9Pq5spY7a26eG8sIRd+UBmOZpwuY2T+UkpZamzeZsJo2SvuErNEFmh2Aeq+DvFRtCgoeM0lRzjmq24riFRo1l29t7n/L17GhyiD0z7zqh7xKTT+/zmtor4DClR7hPUphyzGEo8+hr83mtg6G+G/J7ZpkcH+WM6gRDZaJ9fCPh/QFkQU8Fu3Xq64dMAOuFIQ/+qbrsmpcGHbxQdmy47wNAs8QeQMlUN1bLW2dLWeM8rNhtBuuE2Rvs8KIrkU8Sigge/uBRAcEPsctMCNLVi50tMyw+vjdRM8R6v13jwuQla9ACOXU+LajAgECgXj1Nrkld6Nf6cgpgvfo49X8DuUO3XwD6gKR4VeesYjuL+iWzowmxTumuMoErHd2IXuccCUjH2Qy727UZUcCZoYmZXPW8pMAF/Z0JdMDeEwru31'
$dest = Join-Path $env:LOCALAPPDATA 'Canvasfox'
$old = Join-Path $env:LOCALAPPDATA 'Canvasea'
$temp = $null
$app = Join-Path $dest 'firefox'
$marker = Join-Path $dest 'channel'
$applied = Join-Path $dest 'applied.txt'
$added = 'canvasfox', 'canvasfox.new', 'canvasfox.old', 'canvasfox.download', 'canvasfox.cfg', 'defaults\pref\canvasfox-autoconfig.js', 'browser\.purgecaches',
  'canvasea', 'canvasea.new', 'canvasea.cfg', 'defaults\pref\canvasea-autoconfig.js'
$ours = 'canvasfox-autoconfig.js', 'canvasea-autoconfig.js'
$shortcuts = [Environment]::GetFolderPath('Programs'), [Environment]::GetFolderPath('Desktop') |
  ForEach-Object { Join-Path $_ 'Canvasfox.lnk' }

function Read-Choice($question, $options) {
  if ($Ui) {
    Write-Host "@ask|$question|$($options -join '|')"
    $answer = [Console]::In.ReadLine()
    if ($answer -notmatch '^[1-9]$') { throw 'Setup was closed.' }
    return [int]$answer
  }
  Write-Host "`n$question"
  for ($i = 0; $i -lt $options.Count; $i++) { Write-Host "  $($i + 1)) $($options[$i])" }
  do { $answer = "$(Read-Host 'Type a number and press Enter')".Trim() }
  until ($answer -match '^[1-9]$' -and [int]$answer -le $options.Count)
  [int]$answer
}

function Test-Firefox($dir) { $dir -and (Test-Path (Join-Path $dir 'omni.ja')) }

function Clear-Canvasfox($dir) {
  if (-not (Test-Firefox $dir)) { return }
  foreach ($name in $added) {
    $path = Join-Path $dir $name
    if (Test-Path $path) { Remove-Item -Recurse -Force $path }
  }
}

function Assert-Signed($root) {
  if (-not $releaseKey) { return }
  $bad = 'The download is not signed by the Canvasfox release key.'
  if (-not (Test-Path "$root\release.txt") -or -not (Test-Path "$root\release.sig")) { throw $bad }
  $rsa = New-Object Security.Cryptography.RSACryptoServiceProvider
  $rsa.FromXmlString("<RSAKeyValue><Modulus>$releaseKey</Modulus><Exponent>AQAB</Exponent></RSAKeyValue>")
  $bytes = [IO.File]::ReadAllBytes("$root\release.txt")
  if (-not $rsa.VerifyData($bytes, 'SHA256', [Convert]::FromBase64String((Get-Content "$root\release.sig" -Raw)))) { throw $bad }
  $listed = @{}
  foreach ($line in [Text.Encoding]::UTF8.GetString($bytes) -split "`n") {
    if ($line -match '^([0-9a-f]{64})  (.+)$') { $listed[$Matches[2]] = $Matches[1] }
  }
  foreach ($path in $listed.Keys) {
    if (-not (Test-Path -LiteralPath "$root\$path") -or (Get-FileHash -LiteralPath "$root\$path").Hash -ne $listed[$path]) { throw $bad }
  }
  foreach ($file in Get-ChildItem "$root\src", "$root\loader" -Recurse -File -Force) {
    if (-not $listed.ContainsKey($file.FullName.Substring($root.Length + 1).Replace('\', '/'))) { throw $bad }
  }
}

function Get-Source {
  if ($script:From) { return $script:From }
  if ($env:CANVASFOX_SOURCE) { return ($script:From = $env:CANVASFOX_SOURCE) }
  $script:temp = Join-Path $env:TEMP "canvasfox-source-$(Get-Random)"
  New-Item -ItemType Directory -Force $script:temp | Out-Null
  $zip = $env:CANVASFOX_ARCHIVE
  if (-not $zip) {
    Write-Host 'Downloading the latest Canvasfox...'
    $zip = Join-Path $script:temp 'canvasfox.zip'
    Invoke-WebRequest "https://codeload.github.com/$repo/zip/refs/heads/main" -OutFile $zip -UseBasicParsing
  }
  Expand-Archive $zip "$($script:temp)\out" -Force
  $root = (Get-ChildItem "$($script:temp)\out" -Directory | Select-Object -First 1).FullName
  if (-not (Test-Path "$root\loader\canvasfox.cfg")) { throw 'The download does not contain Canvasfox.' }
  Assert-Signed $root
  $script:From = $root
  $script:From
}

function Add-Canvasfox($dir) {
  $from = Get-Source
  Clear-Canvasfox $dir
  Copy-Item "$from\src" "$dir\canvasfox" -Recurse
  Set-Content "$dir\canvasfox\chrome.manifest" 'content canvasfox ./' -Encoding ascii
  New-Item -ItemType Directory -Force "$dir\defaults\pref" | Out-Null
  Copy-Item "$from\loader\canvasfox.cfg" $dir
  Copy-Item "$from\loader\autoconfig.js" "$dir\defaults\pref\canvasfox-autoconfig.js"
  Set-Content "$dir\browser\.purgecaches" '' -Encoding ascii
}

function Test-Writable($dir) {
  try {
    $probe = Join-Path $dir "canvasfox-probe-$(Get-Random)"
    [IO.File]::WriteAllText($probe, '')
    Remove-Item $probe
    $true
  } catch { $false }
}

function Invoke-OnFirefox($task, $dir) {
  if (Test-Writable $dir) {
    if ($task -eq 'add') { Add-Canvasfox $dir } else { Clear-Canvasfox $dir }
    return
  }
  $extra = if ($task -eq 'add') { " -From `"$(Get-Source)`"" }
  Write-Host 'Windows will ask for permission to change that Firefox.'
  $arguments = "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`" -Elevated $task -FirefoxDir `"$dir`"$extra"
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
  Get-Process firefox -ErrorAction SilentlyContinue | Where-Object { $_.Path -like "$app\*" -or $_.Path -like "$old\firefox\*" }
}

function Assert-Closed {
  while (Get-Running) {
    if ((Read-Choice 'Canvasfox is still running.' 'I closed it, continue', 'Close it for me') -eq 2) {
      Get-Running | Stop-Process -Force -ErrorAction SilentlyContinue
      Start-Sleep -Seconds 1
    }
  }
}

function Move-OldInstall {
  if (-not (Test-Path $old)) { return }
  New-Item -ItemType Directory -Force $dest | Out-Null
  foreach ($name in 'Profile', 'Profile-esr', 'channel', 'applied.txt', 'firefox') {
    if ((Test-Path "$old\$name") -and -not (Test-Path "$dest\$name")) { Move-Item "$old\$name" "$dest\$name" }
  }
  $stale = @("$old\Canvasea.ico", "$old\Uninstall.exe")
  if (-not $env:CANVASFOX_NO_SHORTCUTS) {
    $stale += $shortcuts -replace 'Canvasfox\.lnk$', 'Canvasea.lnk'
    Remove-Item 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Canvasea' -ErrorAction SilentlyContinue
  }
  $stale | Where-Object { Test-Path $_ } | Remove-Item -Force
  if (-not (Get-ChildItem $old -Force)) { Remove-Item $old -Force }
}

function Get-Firefox {
  $temp = Join-Path $env:TEMP "canvasfox-$(Get-Random)"
  New-Item -ItemType Directory -Force $temp | Out-Null
  try {
    Write-Host 'Downloading Firefox from Mozilla...'
    $setup = Join-Path $temp 'firefox-setup.exe'
    $download = Invoke-WebRequest "https://download.mozilla.org/?product=firefox-latest-ssl&os=win64&lang=en-US" -OutFile $setup -UseBasicParsing -PassThru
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
    Set-Content $marker 'latest' -Encoding ascii
  } finally {
    Remove-Item -Recurse -Force $temp -ErrorAction SilentlyContinue
  }
}

function Get-Version($dir) {
  $file = 'canvasfox', 'canvasea' | ForEach-Object { "$dir\$_\version.txt" } | Where-Object { Test-Path $_ } | Select-Object -First 1
  if ($file) { "$(Get-Content $file -TotalCount 1)".Trim() } else { 'an early version' }
}

function Get-Newest {
  try {
    if ($env:CANVASFOX_SOURCE -or $env:CANVASFOX_ARCHIVE) { $text = Get-Content "$(Get-Source)\src\version.txt" -TotalCount 1 }
    else { $text = (Invoke-WebRequest "https://raw.githubusercontent.com/$repo/main/src/version.txt" -UseBasicParsing).Content }
    if ("$text".Trim() -match '^\d+(\.\d+)+$') { return "$text".Trim() }
  } catch { }
  $null
}

function Test-Current($version, $newest) {
  $have, $want = ($version -as [version]), ($newest -as [version])
  $have -and $want -and $have -ge $want
}

function Find-Installed {
  $root = if (Test-Firefox $app) { $dest } elseif (Test-Firefox "$old\firefox") { $old }
  if ($root) {
    $esr = if ((Test-Path "$root\channel") -and "$(Get-Content "$root\channel" -TotalCount 1)".Trim() -eq 'esr') { ' on ESR' }
    [pscustomobject]@{ Copy = $true; Version = "$(Get-Version "$root\firefox")$esr"; Label = 'separate copy' }
  }
  $dirs = @($FirefoxDir) + @($applied, "$old\applied.txt" | Where-Object { Test-Path $_ } | ForEach-Object { Get-Content $_ }) + @(Find-Firefox)
  foreach ($dir in $dirs | Where-Object { $_ } | Select-Object -Unique) {
    if ((Test-Path "$dir\canvasfox.cfg") -or (Test-Path "$dir\canvasea.cfg")) {
      [pscustomobject]@{ Copy = $false; Dir = $dir; Version = Get-Version $dir; Label = "added to $dir" }
    }
  }
}

function Show-Open($root) {
  if ($Ui) { Write-Host "@open|$root\firefox\firefox.exe|$root\Profile" }
}

function Show-ForUi($items, $newest) {
  $current = @($items | Where-Object { Test-Current $_.Version $newest })
  $shown = $newest
  if ($current -and $current.Count -eq @($items).Count) { $shown = "$($current | ForEach-Object { [version]$_.Version } | Sort-Object | Select-Object -Last 1)" }
  if ($shown) { Write-Host "@newest|$shown" }
  foreach ($item in $items) {
    $version = if (Test-Current $item.Version $newest) { $shown } else { $item.Version }
    if ($item.Copy) {
      Write-Host "@copy|$version|latest"
      if (Test-Firefox $app) { Show-Open $dest }
    } else { Write-Host "@added|$version|$($item.Dir)" }
  }
  $own = Find-Firefox
  if ($own -and -not ($items | Where-Object { -not $_.Copy -and $_.Dir -eq $own })) { Write-Host "@firefox|$own" }
}

function Show-Installed($items, $newest) {
  Write-Host "`nFound Canvasfox on this computer:"
  foreach ($item in $items) { Write-Host "  $($item.Version) ($($item.Label))" }
  Write-Host $(if ($newest) { "Newest version: $newest" } else { 'Could not check for the newest version.' })
}

function Update-Installed($items) {
  foreach ($item in $items) {
    if ($item.Copy) {
      Install-Copy
    } else {
      $script:FirefoxDir = $item.Dir
      Add-ToExisting
    }
  }
}

function Remove-Strays {
  if ($env:CANVASFOX_NO_SHORTCUTS) { return }
  $shell = New-Object -ComObject WScript.Shell
  $programs = [Environment]::GetFolderPath('Programs')
  foreach ($path in 'Firefox.lnk', 'Firefox Private Browsing.lnk' | ForEach-Object { Join-Path $programs $_ }) {
    $target = if (Test-Path $path) { $shell.CreateShortcut($path).TargetPath }
    if ($target -like "$dest\*" -or $target -like "$old\*") { Remove-Item $path -Force }
  }
  $run = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'
  (Get-ItemProperty $run -ErrorAction SilentlyContinue).PSObject.Properties |
    Where-Object { $_.Name -like 'Mozilla-Firefox-*' -and ("$($_.Value)" -like "*$dest\*" -or "$($_.Value)" -like "*$old\*") } |
    ForEach-Object { Remove-ItemProperty $run -Name $_.Name }
}

function Install-Copy {
  Assert-Closed
  Get-Source | Out-Null
  Move-OldInstall
  if (-not (Test-Firefox $app) -or -not (Test-Path $marker) -or (Get-Content $marker) -ne 'latest') { Get-Firefox }
  Add-Canvasfox $app
  Remove-Item "$app\private_browsing.exe" -Force -ErrorAction SilentlyContinue
  Remove-Strays
  $icons = "$app\browser\chrome\icons\default"
  New-Item -ItemType Directory -Force $icons | Out-Null
  $icon = "$(Get-Source)\installer\canvasfox.ico"
  Copy-Item $icon "$icons\main-window.ico" -Force
  Copy-Item $icon "$dest\Canvasfox.ico" -Force
  $profileDir = Join-Path $dest 'Profile'
  if (-not (Test-Path $profileDir) -and (Test-Path "$dest\Profile-esr")) { Move-Item "$dest\Profile-esr" $profileDir }
  $shell = New-Object -ComObject WScript.Shell
  foreach ($path in $shortcuts | Where-Object { -not $env:CANVASFOX_NO_SHORTCUTS }) {
    $link = $shell.CreateShortcut($path)
    $link.TargetPath = "$app\firefox.exe"
    $link.Arguments = "-profile `"$profileDir`""
    $link.WorkingDirectory = $app
    $link.IconLocation = "$dest\Canvasfox.ico"
    $link.Save()
  }
  Show-Open $dest
  Write-Host 'Done. Open Canvasfox from the desktop or Start menu.'
}

function Add-ToExisting {
  $dir = $FirefoxDir
  if (-not $dir) { $dir = Find-Firefox }
  if (-not $dir -and $Ui) { throw 'Firefox was not found on this computer.' }
  if (-not $dir) { $dir = Read-Host 'Firefox was not found. Enter the folder that holds firefox.exe' }
  $dir = "$dir".Trim('"').TrimEnd('\')
  if (-not (Test-Firefox $dir)) { throw "No Firefox in $dir. The Microsoft Store version cannot be changed." }
  $other = Get-ChildItem "$dir\defaults\pref\*.js" -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -notin $ours -and (Select-String -Path $_.FullName -Pattern 'general\.config\.filename' -Quiet) }
  if ($other) { throw "That Firefox already loads another startup configuration ($($other[0].Name)). Use the separate copy." }
  Invoke-OnFirefox add $dir
  New-Item -ItemType Directory -Force $dest | Out-Null
  if (-not (Test-Path $applied) -or (Get-Content $applied) -notcontains $dir) { Add-Content $applied $dir }
  Write-Host "Done. Restart Firefox. Canvasfox was added to $dir."
}

function Remove-All {
  Assert-Closed
  Move-OldInstall
  $targets = @()
  if (Test-Path $applied) { $targets += Get-Content $applied }
  $targets += $FirefoxDir, (Find-Firefox)
  foreach ($dir in $targets | Select-Object -Unique) {
    if ($dir -and ((Test-Path "$dir\canvasfox.cfg") -or (Test-Path "$dir\canvasea.cfg"))) {
      Invoke-OnFirefox clear $dir
      Write-Host "Removed from $dir. Restart Firefox."
    }
  }
  Assert-Closed
  Remove-Strays
  foreach ($path in @($app, $marker, $applied, "$dest\Canvasfox.ico", "$dest\Uninstall.exe", "$dest\CanvasfoxSetup.exe") + @($shortcuts | Where-Object { -not $env:CANVASFOX_NO_SHORTCUTS })) {
    if (Test-Path $path) { Remove-Item -Recurse -Force $path }
  }
  if (-not $env:CANVASFOX_NO_SHORTCUTS) { Remove-Item 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Canvasfox' -ErrorAction SilentlyContinue }
  $profiles = Get-ChildItem $dest -Directory -Filter 'Profile*' -ErrorAction SilentlyContinue
  if ($profiles -and (Read-Choice 'Your Canvasfox bookmarks, history and passwords:' 'Keep them', 'Delete them') -eq 2) {
    $profiles | Remove-Item -Recurse -Force
  }
  if ((Test-Path $dest) -and -not (Get-ChildItem $dest -Force)) { Remove-Item $dest -Force }
  Write-Host 'Canvasfox removed.'
}

function Remove-Temp {
  if ($script:temp) { Remove-Item -Recurse -Force $script:temp -ErrorAction SilentlyContinue }
}

trap {
  Remove-Temp
  if ($Ui) { Write-Host "@error|$($_.Exception.Message -replace '\s+', ' ')" } else { Write-Host $_.Exception.Message -ForegroundColor Red }
  exit 1
}

if ($Elevated) {
  try {
    if ($Elevated -eq 'add') { Add-Canvasfox $FirefoxDir } else { Clear-Canvasfox $FirefoxDir }
    exit 0
  } catch {
    Write-Host $_
    exit 1
  }
}

$installed = @()
if (-not $Mode -or $Mode -in 'update', 'check') { $installed = @(Find-Installed) }
if ($Ui -and $Mode -eq 'check') { Show-ForUi $installed (Get-Newest) }
elseif ($installed) {
  $newest = Get-Newest
  Show-Installed $installed $newest
  if (-not $Mode) {
    $current = $newest -and -not ($installed | Where-Object { -not (Test-Current $_.Version $newest) })
    $nightly = $current -and ($installed | Where-Object { $_.Version -ne $newest })
    $first = if ($nightly) { "Go back to the older Stable version $newest" } elseif ($current) { 'Reinstall it (already up to date)' } elseif ($newest) { "Update to $newest (recommended)" } else { 'Update it' }
    $picked = Read-Choice 'What do you want to do?' $first, 'Something else (install or remove)', 'Close'
    if ($picked -eq 1) { $Mode = 'update' }
    if ($picked -eq 3) { Remove-Temp; exit 0 }
  }
} elseif ($Mode -in 'update', 'check') { throw 'Canvasfox is not installed yet.' }

if (-not $Mode) {
  $picked = Read-Choice 'Canvasfox' 'Install a separate copy of Firefox with Canvasfox (recommended)', 'Add Canvasfox to the Firefox you already have', 'Remove Canvasfox'
  $Mode = ('new', 'existing', 'remove')[$picked - 1]
  if ($Mode -eq 'existing' -and (Read-Choice 'This changes every profile of that Firefox.' 'Continue', 'Cancel') -ne 1) { exit 0 }
}
switch ($Mode) {
  'new' { Install-Copy }
  'existing' { Add-ToExisting }
  'remove' { Remove-All }
  'update' { Update-Installed $installed }
}
Remove-Temp
