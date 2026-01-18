@echo off
chcp 65001 >nul
echo ========================================
echo   DT-AI-Helper 测试环境检查
echo   阶段一：环境准备与配置测试
echo ========================================
echo.

:: 创建测试结果文件
set RESULT_FILE=test_results_phase1.txt
echo DT-AI-Helper 阶段一测试结果 > %RESULT_FILE%
echo 测试时间: %date% %time% >> %RESULT_FILE%
echo ======================================== >> %RESULT_FILE%
echo. >> %RESULT_FILE%

:: 1.1 系统环境检查
echo [1/4] 系统环境检查...
echo [1/4] 系统环境检查 >> %RESULT_FILE%
echo ---------------------------------------- >> %RESULT_FILE%

:: 检查操作系统
echo   检查操作系统版本...
ver | findstr /i "Windows" >nul
if %errorlevel%==0 (
    echo   ✓ 操作系统: Windows
    echo   ✓ 操作系统: Windows >> %RESULT_FILE%
    ver >> %RESULT_FILE%
) else (
    echo   ✗ 操作系统检查失败
    echo   ✗ 操作系统检查失败 >> %RESULT_FILE%
)

:: 检查Python版本
echo   检查Python版本...
python --version >nul 2>&1
if %errorlevel%==0 (
    for /f "tokens=*" %%i in ('python --version 2^>^&1') do set PYTHON_VER=%%i
    echo   ✓ Python: !PYTHON_VER!
    echo   ✓ Python: !PYTHON_VER! >> %RESULT_FILE%
) else (
    echo   ✗ Python未安装或未添加到PATH
    echo   ✗ Python未安装或未添加到PATH >> %RESULT_FILE%
)

:: 检查Node.js版本
echo   检查Node.js版本...
node -v >nul 2>&1
if %errorlevel%==0 (
    for /f "tokens=*" %%i in ('node -v 2^>^&1') do set NODE_VER=%%i
    echo   ✓ Node.js: !NODE_VER!
    echo   ✓ Node.js: !NODE_VER! >> %RESULT_FILE%
) else (
    echo   ✗ Node.js未安装或未添加到PATH
    echo   ✗ Node.js未安装或未添加到PATH >> %RESULT_FILE%
)

:: 检查虚拟环境
echo   检查Python虚拟环境...
if exist ".venv\Scripts\activate.bat" (
    echo   ✓ 虚拟环境存在: .venv
    echo   ✓ 虚拟环境存在: .venv >> %RESULT_FILE%
) else (
    echo   ✗ 虚拟环境不存在
    echo   ✗ 虚拟环境不存在 >> %RESULT_FILE%
)

echo.
echo. >> %RESULT_FILE%

:: 1.2 微信环境检查
echo [2/4] 微信环境检查...
echo [2/4] 微信环境检查 >> %RESULT_FILE%
echo ---------------------------------------- >> %RESULT_FILE%

:: 检查微信进程
echo   检查微信进程...
tasklist | findstr /i "WeChat.exe" >nul
if %errorlevel%==0 (
    echo   ✓ 微信进程正在运行
    echo   ✓ 微信进程正在运行 >> %RESULT_FILE%
) else (
    echo   ✗ 微信未运行
    echo   ✗ 微信未运行 >> %RESULT_FILE%
)

echo.
echo. >> %RESULT_FILE%

:: 1.3 配置文件验证
echo [3/4] 配置文件验证...
echo [3/4] 配置文件验证 >> %RESULT_FILE%
echo ---------------------------------------- >> %RESULT_FILE%

:: 检查AI配置文件
echo   检查AI配置文件...
if exist "config\ai_config.json" (
    echo   ✓ AI配置文件存在: config\ai_config.json
    echo   ✓ AI配置文件存在: config\ai_config.json >> %RESULT_FILE%
) else (
    echo   ✗ AI配置文件不存在
    echo   ✗ AI配置文件不存在 >> %RESULT_FILE%
)

:: 检查数据库文件
echo   检查数据库文件...
if exist "python\ai_expert.db" (
    echo   ✓ 数据库文件存在: python\ai_expert.db
    echo   ✓ 数据库文件存在: python\ai_expert.db >> %RESULT_FILE%
) else if exist "ai_expert.db" (
    echo   ✓ 数据库文件存在: ai_expert.db
    echo   ✓ 数据库文件存在: ai_expert.db >> %RESULT_FILE%
) else (
    echo   ✗ 数据库文件不存在
    echo   ✗ 数据库文件不存在 >> %RESULT_FILE%
)

:: 检查日志目录
echo   检查日志目录...
if exist "logs\" (
    echo   ✓ 日志目录存在: logs\
    echo   ✓ 日志目录存在: logs\ >> %RESULT_FILE%
) else (
    echo   ✗ 日志目录不存在
    echo   ✗ 日志目录不存在 >> %RESULT_FILE%
)

:: 检查向量存储目录
echo   检查向量存储目录...
if exist "python\data\vector_store\" (
    echo   ✓ 向量存储目录存在: python\data\vector_store\
    echo   ✓ 向量存储目录存在: python\data\vector_store\ >> %RESULT_FILE%
) else (
    echo   ✗ 向量存储目录不存在
    echo   ✗ 向量存储目录不存在 >> %RESULT_FILE%
)

echo.
echo. >> %RESULT_FILE%

:: 1.4 服务启动测试
echo [4/4] 服务端口检查...
echo [4/4] 服务端口检查 >> %RESULT_FILE%
echo ---------------------------------------- >> %RESULT_FILE%

:: 检查端口5000
echo   检查后端端口5000...
netstat -ano | findstr ":5000" >nul
if %errorlevel%==0 (
    echo   ✓ 端口5000已被占用（后端服务可能正在运行）
    echo   ✓ 端口5000已被占用（后端服务可能正在运行） >> %RESULT_FILE%
) else (
    echo   ○ 端口5000空闲（后端服务未启动）
    echo   ○ 端口5000空闲（后端服务未启动） >> %RESULT_FILE%
)

:: 检查端口5173
echo   检查前端端口5173...
netstat -ano | findstr ":5173" >nul
if %errorlevel%==0 (
    echo   ✓ 端口5173已被占用（前端服务可能正在运行）
    echo   ✓ 端口5173已被占用（前端服务可能正在运行） >> %RESULT_FILE%
) else (
    echo   ○ 端口5173空闲（前端服务未启动）
    echo   ○ 端口5173空闲（前端服务未启动） >> %RESULT_FILE%
)

echo.
echo. >> %RESULT_FILE%
echo ========================================
echo 测试完成！结果已保存到: %RESULT_FILE%
echo ========================================
echo.
echo 按任意键查看详细结果...
pause >nul
type %RESULT_FILE%
echo.
echo 按任意键退出...
pause >nul

