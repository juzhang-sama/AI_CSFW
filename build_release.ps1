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
Write-Host "--- [2/4] Building Python Backend ---" -ForegroundColor Cyan
cd python
python -m PyInstaller --clean api_server.spec
cd ..

# 确保目标目录存在且干净
if (!(Test-Path "python/dist")) {
    Write-Host "Error: PyInstaller build failed!" -ForegroundColor Red
    exit 1
}

# 准备打包资源：将生成的 exe 移动到 electron 预期的资源路径
if (!(Test-Path "python/bin")) { New-Item -ItemType Directory -Path "python/bin" }
# PyInstaller 生成的是文件夹模式，exe 在 dist/dt-ai-backend/ 目录下
Copy-Item "python/dist/dt-ai-backend/dt-ai-backend.exe" "python/dt-ai-backend.exe" -Force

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
