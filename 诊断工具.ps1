# DT-AI-Helper 启动问题诊断工具
# 使用方法: 安装并启动程序后，运行此脚本

$ErrorActionPreference = "Continue"

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  DT-AI-Helper 启动问题诊断工具" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan

# 1. 检查进程
Write-Host "`n[1] 检查进程状态" -ForegroundColor Yellow
$mainProcess = Get-Process | Where-Object { $_.ProcessName -like "*DT-AI*" } -ErrorAction SilentlyContinue
$backendProcess = Get-Process | Where-Object { $_.ProcessName -like "*backend*" } -ErrorAction SilentlyContinue

if ($mainProcess) {
    Write-Host "  ✓ 主进程运行中" -ForegroundColor Green
    $mainProcess | Format-Table Id, ProcessName, CPU, WorkingSet -AutoSize
} else {
    Write-Host "  ✗ 主进程未运行" -ForegroundColor Red
}

if ($backendProcess) {
    Write-Host "  ✓ 后端进程运行中" -ForegroundColor Green
    $backendProcess | Format-Table Id, ProcessName, CPU, WorkingSet -AutoSize
} else {
    Write-Host "  ⚠ 后端进程未运行" -ForegroundColor Yellow
}

# 2. 检查端口占用
Write-Host "`n[2] 检查端口占用 (Flask 默认 5000)" -ForegroundColor Yellow
$port5000 = netstat -ano | findstr :5000
if ($port5000) {
    Write-Host "  端口 5000 被占用:" -ForegroundColor Yellow
    Write-Host "  $port5000"
} else {
    Write-Host "  端口 5000 未被占用" -ForegroundColor Green
}

# 3. 检查安装目录
Write-Host "`n[3] 检查安装目录" -ForegroundColor Yellow
$installPath = "$env:LOCALAPPDATA\Programs\DT-AI-Helper"
if (Test-Path $installPath) {
    Write-Host "  ✓ 安装目录存在: $installPath" -ForegroundColor Green
    
    # 检查关键文件
    $files = @(
        "DT-AI-Helper.exe",
        "resources\app.asar",
        "resources\python\dt-ai-backend.exe"
    )
    
    foreach ($file in $files) {
        $fullPath = Join-Path $installPath $file
        if (Test-Path $fullPath) {
            $size = [math]::Round((Get-Item $fullPath).Length / 1MB, 2)
            Write-Host "    ✓ $file ($size MB)" -ForegroundColor Green
        } else {
            Write-Host "    ✗ $file 缺失" -ForegroundColor Red
        }
    }
} else {
    Write-Host "  ✗ 安装目录不存在" -ForegroundColor Red
}

# 4. 检查日志文件
Write-Host "`n[4] 检查日志文件" -ForegroundColor Yellow
$logPaths = @(
    "$env:APPDATA\DT-AI-Helper\logs",
    "$env:LOCALAPPDATA\DT-AI-Helper\logs",
    "$installPath\logs"
)

$foundLogs = $false
foreach ($logPath in $logPaths) {
    if (Test-Path $logPath) {
        Write-Host "  ✓ 找到日志目录: $logPath" -ForegroundColor Green
        $logs = Get-ChildItem $logPath -Filter "*.log" -ErrorAction SilentlyContinue
        if ($logs) {
            Write-Host "    日志文件:"
            $logs | Format-Table Name, Length, LastWriteTime -AutoSize
            $foundLogs = $true
        }
    }
}

if (-not $foundLogs) {
    Write-Host "  ⚠ 未找到日志文件" -ForegroundColor Yellow
}

# 5. 检查窗口
Write-Host "`n[5] 检查窗口状态" -ForegroundColor Yellow
Add-Type @"
    using System;
    using System.Runtime.InteropServices;
    public class Win32 {
        [DllImport("user32.dll")]
        public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
        public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
        
        [DllImport("user32.dll")]
        public static extern int GetWindowText(IntPtr hWnd, System.Text.StringBuilder lpString, int nMaxCount);
        
        [DllImport("user32.dll")]
        public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
        
        [DllImport("user32.dll")]
        public static extern bool IsWindowVisible(IntPtr hWnd);
    }
"@

if ($mainProcess) {
    $found = $false
    [Win32]::EnumWindows({
        param($hwnd, $lParam)
        $processId = 0
        [Win32]::GetWindowThreadProcessId($hwnd, [ref]$processId) | Out-Null
        
        if ($processId -eq $mainProcess.Id) {
            $title = New-Object System.Text.StringBuilder 256
            [Win32]::GetWindowText($hwnd, $title, 256) | Out-Null
            $visible = [Win32]::IsWindowVisible($hwnd)
            
            if ($title.Length -gt 0) {
                Write-Host "    窗口标题: $($title.ToString())" -ForegroundColor Cyan
                Write-Host "    可见性: $visible" -ForegroundColor $(if($visible){"Green"}else{"Red"})
                $script:found = $true
            }
        }
        return $true
    }, [IntPtr]::Zero) | Out-Null
    
    if (-not $found) {
        Write-Host "  ✗ 未找到窗口" -ForegroundColor Red
    }
}

# 6. 系统信息
Write-Host "`n[6] 系统信息" -ForegroundColor Yellow
Write-Host "  Windows 版本: $([System.Environment]::OSVersion.VersionString)"
Write-Host "  显示器数量: $([System.Windows.Forms.Screen]::AllScreens.Count)"

# 7. 建议
Write-Host "`n============================================" -ForegroundColor Cyan
Write-Host "  诊断建议" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan

if (-not $backendProcess) {
    Write-Host "⚠ 后端进程未启动 - 可能是主要问题" -ForegroundColor Yellow
    Write-Host "  建议: 手动运行后端测试"
    Write-Host "  命令: $installPath\resources\python\dt-ai-backend.exe"
}

if (-not $foundLogs) {
    Write-Host "⚠ 没有日志输出 - 需要添加日志功能" -ForegroundColor Yellow
}

Write-Host "`n按任意键退出..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

