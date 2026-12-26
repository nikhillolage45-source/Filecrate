$ErrorActionPreference = 'Stop'

$SourceDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$AppRoot = Join-Path $env:LOCALAPPDATA 'FileCrate\App'
$SpoolDir = Join-Path $env:LOCALAPPDATA 'FileCrate\Spool'
$WatchDir = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'FileCrate AutoCAD Plots'
$SpoolFile = Join-Path $SpoolDir 'incoming.pdf'

Write-Host "Installing FileCrate Desktop & Virtual PDF Printer..." -ForegroundColor Cyan

New-Item -ItemType Directory -Path $AppRoot -Force | Out-Null
New-Item -ItemType Directory -Path $SpoolDir -Force | Out-Null
New-Item -ItemType Directory -Path $WatchDir -Force | Out-Null

# Copy FileCrateDesktop.exe and offline web bundle into %LOCALAPPDATA%\FileCrate\App
Copy-Item (Join-Path $SourceDir 'FileCrateDesktop.exe') (Join-Path $AppRoot 'FileCrateDesktop.exe') -Force
$WebDest = Join-Path $AppRoot 'web'
if (Test-Path $WebDest) { Remove-Item $WebDest -Recurse -Force }
Copy-Item (Join-Path $SourceDir 'web') $WebDest -Recurse -Force

# Register Windows Virtual Printer ("FileCrate PDF") using built-in Microsoft Print To PDF driver
$driver = Get-PrinterDriver -Name 'Microsoft Print To PDF' -ErrorAction SilentlyContinue
if (-not $driver) {
    throw "Microsoft Print To PDF driver was not found on this Windows installation."
}

if (-not (Get-PrinterPort -Name $SpoolFile -ErrorAction SilentlyContinue)) {
    Add-PrinterPort -Name $SpoolFile
}

$existing = Get-Printer -Name 'FileCrate PDF' -ErrorAction SilentlyContinue
if ($existing) {
    Remove-Printer -Name 'FileCrate PDF'
}
Add-Printer -Name 'FileCrate PDF' -DriverName 'Microsoft Print To PDF' -PortName $SpoolFile

# Create Desktop shortcut
$DesktopPath = [Environment]::GetFolderPath('Desktop')
$ShortcutPath = Join-Path $DesktopPath 'FileCrate Print Collector.lnk'
$WshShell = New-Object -ComObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut($ShortcutPath)
$Shortcut.TargetPath = Join-Path $AppRoot 'FileCrateDesktop.exe'
$Shortcut.WorkingDirectory = $AppRoot
$Shortcut.Description = 'FileCrate Desktop Print Collector for AutoCAD & Windows'
$Shortcut.Save()

Write-Host ""
Write-Host "SUCCESS! 'FileCrate PDF' printer is now installed in Windows." -ForegroundColor Green
Write-Host "In AutoCAD (Ctrl+P), select 'FileCrate PDF' as your printer to collect & merge sheets!" -ForegroundColor Yellow

Start-Process (Join-Path $AppRoot 'FileCrateDesktop.exe')
