@echo off
echo ========================================
echo 重启前端服务以加载新的环境变量
echo ========================================
echo.

echo 正在查找并停止前端进程...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5173') do (
    taskkill /F /PID %%a 2>nul
)

echo 等待 2 秒...
timeout /t 2 /nobreak >nul

echo 启动前端服务...
start "Frontend" cmd /k "npm run dev"

echo.
echo ========================================
echo 前端服务已重启
echo 请在浏览器中刷新页面并重试 AI 回复生成
echo ========================================
pause

