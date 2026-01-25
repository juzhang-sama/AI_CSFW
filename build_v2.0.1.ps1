# DT-AI-Helper v2.0.1 完整构建脚本
# 修复：窗口不显示问题
# 使用方法：重启电脑后，右键以管理员身份运行此脚本

$ErrorActionPreference = "Stop"

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  DT-AI-Helper v2.0.1 完整构建" -ForegroundColor Cyan
Write-Host "  修复：窗口显示问题" -ForegroundColor Yellow
Write-Host "============================================" -ForegroundColor Cyan

# Step 1: 清理环境
Write-Host "`n[1/4] 清理环境..." -ForegroundColor Yellow

# 停止所有相关进程
$processes = Get-Process | Where-Object { 
    $_.ProcessName -like "*DT-AI*" -or 
    $_.ProcessName -like "*electron*" -or
    $_.ProcessName -like "*python*"
} -ErrorAction SilentlyContinue

if ($processes) {
    Write-Host "  停止相关进程..."
    $processes | Stop-Process -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2
}

# 清理构建目录
$dirsToClean = @(
    "dist",
    "dist-electron",
    "dist-installer/2.0.1"
)

foreach ($dir in $dirsToClean) {
    if (Test-Path $dir) {
        Write-Host "  清理: $dir"
        Remove-Item -Path $dir -Recurse -Force -ErrorAction SilentlyContinue
    }
}

Write-Host "  ✓ 环境清理完成" -ForegroundColor Green

# Step 2: 验证 Python 后端
Write-Host "`n[2/4] 验证 Python 后端..." -ForegroundColor Yellow

if (Test-Path "python/dt-ai-backend.exe") {
    $size = [math]::Round((Get-Item "python/dt-ai-backend.exe").Length / 1MB, 2)
    Write-Host "  ✓ Python 后端已存在 ($size MB)" -ForegroundColor Green
} else {
    Write-Host "  ✗ Python 后端不存在，需要先构建" -ForegroundColor Red
    Write-Host "  运行: cd python && python -m PyInstaller --clean api_server.spec"
    exit 1
}

# Step 3: 构建前端
Write-Host "`n[3/4] 构建前端..." -ForegroundColor Yellow
Write-Host "  TypeScript 编译 + Vite 构建 + Electron 编译"

npm run build

if ($LASTEXITCODE -ne 0) {
    Write-Host "  ✗ 前端构建失败" -ForegroundColor Red
    exit 1
}

# 验证产物
if (!(Test-Path "dist/index.html")) {
    Write-Host "  ✗ dist/index.html 未生成" -ForegroundColor Red
    exit 1
}

if (!(Test-Path "dist-electron/main.js")) {
    Write-Host "  ✗ dist-electron/main.js 未生成" -ForegroundColor Red
    exit 1
}

Write-Host "  ✓ 前端构建完成" -ForegroundColor Green

# Step 4: 打包 Electron 应用
Write-Host "`n[4/4] 打包 Electron 应用..." -ForegroundColor Yellow
Write-Host "  生成 NSIS 安装程序（这可能需要几分钟）"

npx electron-builder --win --x64

if ($LASTEXITCODE -ne 0) {
    Write-Host "  ✗ Electron 打包失败" -ForegroundColor Red
    exit 1
}

# 验证最终产物
Write-Host "`n============================================" -ForegroundColor Green
Write-Host "  构建验证" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green

if (Test-Path "dist-installer/2.0.1/DT-AI-Helper-Windows-2.0.1-Setup.exe") {
    $setup = Get-Item "dist-installer/2.0.1/DT-AI-Helper-Windows-2.0.1-Setup.exe"
    Write-Host "`n✓ 安装包生成成功！" -ForegroundColor Green
    Write-Host "  文件: $($setup.Name)"
    Write-Host "  大小: $([math]::Round($setup.Length / 1MB, 2)) MB"
    Write-Host "  路径: $($setup.FullName)"
    Write-Host "`n修复内容:"
    Write-Host "  - 添加 show: true 确保窗口显示"
    Write-Host "  - 添加 center: true 窗口居中"
    Write-Host "  - 添加 ready-to-show 事件处理"
    Write-Host "  - 添加详细的日志输出"
    Write-Host "  - 添加错误处理机制"
} else {
    Write-Host "`n✗ 安装包未生成" -ForegroundColor Red
    Write-Host "  检查 dist-installer/2.0.1 目录"
    exit 1
}

Write-Host "`n============================================" -ForegroundColor Green
Write-Host "  ✓ 构建完成！" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green

