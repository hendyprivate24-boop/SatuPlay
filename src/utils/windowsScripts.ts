/**
 * Generates real Windows 10 helper scripts for scanning local PC game launchers
 * and opening SatuPlay as a standalone desktop app window.
 */

export function generatePowerShellScannerScript(
  selectedDrives: string[] = ['C:\\', 'D:\\', 'E:\\', 'F:\\'],
  customFolders: string[] = [],
): string {
  const driveLetters = Array.from(
    new Set(
      selectedDrives
        .map((d) => d.trim().match(/^([a-zA-Z]:)/)?.[1]?.toUpperCase())
        .filter((d): d is string => Boolean(d)),
    ),
  );
  const psDrives = (driveLetters.length > 0 ? driveLetters : ['C:', 'D:', 'E:', 'F:'])
    .map((d) => `"${d}"`)
    .join(', ');

  const cleanedFolders = customFolders
    .map((f) => f.trim().replace(/\//g, '\\').replace(/\\+$/, ''))
    .filter(Boolean);
  const psCustomFolders = cleanedFolders.map((f) => `"${f.replace(/"/g, '`"')}"`).join(', ');

  return `# SatuPlay - Skrip Pemindai Multi-Drive (.exe Only) Windows 10
# Hanya mendeteksi file game .exe pada drive & folder yang dipilih
# (mengabaikan uninstaller, crash handler, setup, dan redist) lalu menyimpan ke satuplay-library.json.

$TargetDrives = @(${psDrives})
$CustomFolders = @(${psCustomFolders})
$OutputPath = Join-Path $PSScriptRoot "satuplay-library.json"
$Games = New-Object System.Collections.Generic.List[object]
$Seen = New-Object System.Collections.Generic.HashSet[string]
$IgnoreRegex = "unins|uninstall|crashhandler|crashreport|vcredist|vc_redist|dxsetup|directx|redist|setup|install|updater|easyanticheat|battleye|webview2|helper"

function Add-ExeGame {
  param(
    [string]$Title,
    [string]$ExePath,
    [string]$InstallDir
  )
  if ([string]::IsNullOrWhiteSpace($ExePath)) { return }
  if (-not $ExePath.ToLower().EndsWith(".exe")) { return }
  $key = $ExePath.Trim().ToLower()
  if (-not $Seen.Add($key)) { return }

  $platform = "standalone"
  $lower = $ExePath.ToLower()
  if ($lower -match "steamapps|steamlibrary|\\\\steam\\\\") { $platform = "steam" }
  elseif ($lower -match "epic games|epicgames") { $platform = "epic" }
  elseif ($lower -match "xboxgames|windowsapps") { $platform = "xbox" }
  elseif ($lower -match "gog galaxy|gog games") { $platform = "gog" }
  elseif ($lower -match "riot games|riotgames") { $platform = "riot" }
  elseif ($lower -match "ubisoft") { $platform = "ubisoft" }
  elseif ($lower -match "ea games|origin games") { $platform = "ea" }

  $sizeGB = 0
  try {
    $bytes = (Get-ChildItem -Path $InstallDir -Recurse -File -ErrorAction SilentlyContinue | Measure-Object -Property Length -Sum).Sum
    if ($bytes) { $sizeGB = [math]::Round(($bytes / 1GB), 1) }
  } catch {}

  $Games.Add([PSCustomObject]@{
    title          = $Title.Trim()
    platform       = $platform
    launchUri      = $ExePath
    executablePath = $ExePath
    installDir     = $InstallDir
    sizeGB         = $sizeGB
    genre          = "PC Game"
    developer      = "$platform Library"
    lastPlayedIso  = $null
  }) | Out-Null
}

function Scan-GameRoot {
  param([string]$RootPath)
  if (-not (Test-Path $RootPath)) { return }
  Get-ChildItem -Path $RootPath -Directory -ErrorAction SilentlyContinue | ForEach-Object {
    $mainExe = Get-ChildItem -Path $_.FullName -Filter "*.exe" -Recurse -Depth 3 -ErrorAction SilentlyContinue |
      Where-Object { $_.Name -notmatch $IgnoreRegex } |
      Sort-Object Length -Descending |
      Select-Object -First 1
    if ($mainExe) {
      Add-ExeGame -Title $_.Name -ExePath $mainExe.FullName -InstallDir $_.FullName
    }
  }
}

$SubRoots = @("Games", "SteamLibrary\\steamapps\\common", "Epic Games", "XboxGames", "GOG Games", "Riot Games")
foreach ($drive in $TargetDrives) {
  foreach ($sub in $SubRoots) {
    Scan-GameRoot -RootPath (Join-Path "$drive\\" $sub)
  }
}

foreach ($folder in $CustomFolders) {
  Scan-GameRoot -RootPath $folder
}

$Result = [PSCustomObject]@{
  exportedAt = (Get-Date).ToString("o")
  source     = "SatuPlay Multi-Drive EXE Scanner ($($TargetDrives -join ', '))"
  games      = $Games
}

$Result | ConvertTo-Json -Depth 6 | Set-Content -Path $OutputPath -Encoding UTF8
Write-Host "Selesai! Ditemukan $($Games.Count) file game .exe di $($TargetDrives -join ', '). Disimpan di: $OutputPath" -ForegroundColor Cyan
`;
}

export function generateBatchLauncherScript(appUrl: string): string {
  const safeUrl = appUrl.trim() || 'http://localhost:3000';
  return `@echo off
title SatuPlay Launcher
:: Membuka SatuPlay sebagai jendela aplikasi Windows 10 mandiri (tanpa toolbar browser)

set "APP_URL=${safeUrl}"

if exist "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" (
  start "" "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" --app=%APP_URL% --window-size=1440,900
  exit /b 0
)

if exist "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" (
  start "" "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" --app=%APP_URL% --window-size=1440,900
  exit /b 0
)

if exist "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" (
  start "" "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" --app=%APP_URL% --window-size=1440,900
  exit /b 0
)

start "" %APP_URL%
`;
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
