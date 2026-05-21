@echo off
chcp 65001 >nul
echo =============================================
echo    AI Chat Backend - 启动脚本 (Windows)
echo =============================================

cd /d "%~dp0"

echo.
echo 检查环境变量文件...
if not exist .env (
    echo ⚠️  未找到 .env 文件，正在从 .env.example 创建...
    copy .env.example .env
    echo ✅ 已创建 .env 文件，请修改配置后重新运行
    pause
    exit /b 1
)

echo ✅ .env 文件存在

echo.
echo 检查 Node.js 版本...
node -v >nul 2>&1
if errorlevel 1 (
    echo ❌ 未检测到 Node.js，请先安装 Node.js 16+
    pause
    exit /b 1
)
for /f "delims=" %%i in ('node -v') do set NODE_VERSION=%%i
echo ✅ Node.js 版本: %NODE_VERSION%

echo.
echo 检查依赖...
if not exist node_modules (
    echo 📦 未检测到 node_modules，正在安装依赖...
    call npm install
    if errorlevel 1 (
        echo ❌ 依赖安装失败
        pause
        exit /b 1
    )
    echo ✅ 依赖安装完成
) else (
    echo ✅ 依赖已存在
)

echo.
echo 初始化数据库...
call node src/config/init-db.js

echo.
echo =============================================
echo    启动服务
echo =============================================
echo.
echo 请选择启动模式:
echo 1. 开发模式 (nodemon，自动重启)
echo 2. 生产模式 (node)
echo.
set /p choice=请输入选项 [1-2]: 

if "%choice%"=="1" (
    echo 🚀 启动开发服务器...
    call npm run dev
) else if "%choice%"=="2" (
    echo 🚀 启动生产服务器...
    call npm start
) else (
    echo ❌ 无效选项
    pause
    exit /b 1
)
