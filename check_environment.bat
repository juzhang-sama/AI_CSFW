@echo off
echo ========================================
echo   DT-AI-Helper 测试环境检查
echo   阶段一：环境准备与配置测试
echo ========================================
echo.

:: 1.1 系统环境检查
echo [1/4] 系统环境检查...
echo ----------------------------------------

:: 检查操作系统
echo   检查操作系统版本...
ver
echo.

:: 检查Python版本
echo   检查Python版本...
python --version
if %errorlevel% neq 0 (
    echo   [错误] Python未安装或未添加到PATH
) else (
    echo   [成功] Python已安装
)
echo.

:: 检查Node.js版本
echo   检查Node.js版本...
node -v
if %errorlevel% neq 0 (
    echo   [错误] Node.js未安装或未添加到PATH
) else (
    echo   [成功] Node.js已安装
)
echo.

:: 检查虚拟环境
echo   检查Python虚拟环境...
if exist ".venv\Scripts\activate.bat" (
    echo   [成功] 虚拟环境存在: .venv
) else (
    echo   [警告] 虚拟环境不存在
)
echo.

:: 1.2 微信环境检查
echo [2/4] 微信环境检查...
echo ----------------------------------------

:: 检查微信进程
echo   检查微信进程...
tasklist | findstr /i "WeChat.exe"
if %errorlevel% equ 0 (
    echo   [成功] 微信进程正在运行
) else (
    echo   [警告] 微信未运行
)
echo.

:: 1.3 配置文件验证
echo [3/4] 配置文件验证...
echo ----------------------------------------

:: 检查AI配置文件
echo   检查AI配置文件...
if exist "config\ai_config.json" (
    echo   [成功] AI配置文件存在: config\ai_config.json
) else (
    echo   [警告] AI配置文件不存在
)

:: 检查数据库文件
echo   检查数据库文件...
if exist "python\ai_expert.db" (
    echo   [成功] 数据库文件存在: python\ai_expert.db
) else if exist "ai_expert.db" (
    echo   [成功] 数据库文件存在: ai_expert.db
) else (
    echo   [警告] 数据库文件不存在
)

:: 检查日志目录
echo   检查日志目录...
if exist "logs\" (
    echo   [成功] 日志目录存在: logs\
) else (
    echo   [警告] 日志目录不存在
)

:: 检查向量存储目录
echo   检查向量存储目录...
if exist "python\data\vector_store\" (
    echo   [成功] 向量存储目录存在: python\data\vector_store\
) else (
    echo   [警告] 向量存储目录不存在
)
echo.

:: 1.4 服务端口检查
echo [4/4] 服务端口检查...
echo ----------------------------------------

:: 检查端口5000
echo   检查后端端口5000...
netstat -ano | findstr ":5000"
if %errorlevel% equ 0 (
    echo   [信息] 端口5000已被占用（后端服务可能正在运行）
) else (
    echo   [信息] 端口5000空闲（后端服务未启动）
)

:: 检查端口5173
echo   检查前端端口5173...
netstat -ano | findstr ":5173"
if %errorlevel% equ 0 (
    echo   [信息] 端口5173已被占用（前端服务可能正在运行）
) else (
    echo   [信息] 端口5173空闲（前端服务未启动）
)
echo.

echo ========================================
echo 测试完成！
echo ========================================
echo.
pause

