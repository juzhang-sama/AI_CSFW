# Liandao AI Helper - Build Script
$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "--- [1/4] Cleaning environment ---" -ForegroundColor Cyan
$pyProcesses = Get-Process python -ErrorAction SilentlyContinue
if ($pyProcesses) {
    Write-Host "Stopping Python processes..." -ForegroundColor Yellow
    Stop-Process -Name python -Force
}

if (Test-Path "dist") { Remove-Item -Path "dist" -Recurse -Force }
if (Test-Path "release") { Remove-Item -Path "release" -Recurse -Force }

Write-Host ""
Write-Host "--- [2/4] Dependencies ---" -ForegroundColor Cyan
# npm install

Write-Host ""
Write-Host "--- [3/4] Building Frontend ---" -ForegroundColor Cyan
npm run build

Write-Host ""
Write-Host "--- [4/4] Packaging Electron App ---" -ForegroundColor Cyan
npx electron-builder --win --x64

Write-Host ""
Write-Host "===============================================" -ForegroundColor Green
Write-Host "Build Successful! Check the release directory." -ForegroundColor Green
Write-Host "===============================================" -ForegroundColor Green
