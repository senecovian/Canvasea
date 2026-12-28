param([ValidateSet('latest', 'esr')][string]$Channel = 'latest', [string]$Dest = "$env:LOCALAPPDATA\Canvasea")
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$app = Join-Path $Dest 'firefox'
$marker = Join-Path $Dest 'channel'
if (Get-Process firefox -ErrorAction SilentlyContinue | Where-Object { $_.Path -like "$app\*" }) {
  Write-Output 'Close Canvasea and run setup again.'
  exit 2
}
$same = (Test-Path "$app\firefox.exe") -and (Test-Path $marker) -and ((Get-Content $marker) -eq $Channel)
if (-not $same) {
  $product = @{ latest = 'firefox-latest-ssl'; esr = 'firefox-esr-latest-ssl' }[$Channel]
  $temp = Join-Path $env:TEMP "canvasea-setup-$(Get-Random)"
  New-Item -ItemType Directory -Force $temp | Out-Null
  try {
    Write-Output 'Downloading Firefox from Mozilla...'
    $setup = Join-Path $temp 'firefox-setup.exe'
    Invoke-WebRequest "https://download.mozilla.org/?product=$product&os=win64&lang=en-US" -OutFile $setup -UseBasicParsing
    $signature = Get-AuthenticodeSignature $setup
    if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'O=Mozilla Corporation') {
      throw 'The download is not signed by Mozilla.'
    }
    Write-Output 'Unpacking...'
    Start-Process $setup -ArgumentList "/ExtractDir=$temp\out" -Wait
    if (-not (Test-Path "$temp\out\core\firefox.exe")) { throw 'Unpacking Firefox failed.' }
    New-Item -ItemType Directory -Force $Dest | Out-Null
    if (Test-Path $app) { Remove-Item -Recurse -Force $app }
    Move-Item "$temp\out\core" $app
    Set-Content $marker $Channel -Encoding ascii
  } finally {
    Remove-Item -Recurse -Force $temp -ErrorAction SilentlyContinue
  }
}
Write-Output 'Adding Canvasea...'
foreach ($old in 'canvasea', 'canvasea.new') {
  if (Test-Path "$app\$old") { Remove-Item -Recurse -Force "$app\$old" }
}
Copy-Item "$PSScriptRoot\files\*" $app -Recurse -Force
Copy-Item "$PSScriptRoot\Canvasea.ico" $Dest -Force
Set-Content "$app\browser\.purgecaches" '' -Encoding ascii
