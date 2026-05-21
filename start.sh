#!/bin/bash

echo "============================================="
echo "   AI Chat Backend - 启动脚本"
echo "============================================="

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo ""
echo "检查环境变量文件..."
if [ ! -f .env ]; then
    echo "⚠️  未找到 .env 文件，正在从 .env.example 创建..."
    cp .env.example .env
    echo "✅ 已创建 .env 文件，请修改配置后重新运行"
    exit 1
fi

echo "✅ .env 文件存在"

echo ""
echo "检查 Node.js 版本..."
NODE_VERSION=$(node -v 2>/dev/null)
if [ $? -ne 0 ]; then
    echo "❌ 未检测到 Node.js，请先安装 Node.js 16+"
    exit 1
fi
echo "✅ Node.js 版本: $NODE_VERSION"

echo ""
echo "检查依赖..."
if [ ! -d node_modules ]; then
    echo "📦 未检测到 node_modules，正在安装依赖..."
    npm install
    if [ $? -ne 0 ]; then
        echo "❌ 依赖安装失败"
        exit 1
    fi
    echo "✅ 依赖安装完成"
else
    echo "✅ 依赖已存在"
fi

echo ""
echo "检查数据库连接并初始化..."
echo "这将创建数据库表结构（如果不存在）"
read -p "是否继续? (y/n): " init_db_choice
echo ""
if [[ $init_db_choice =~ ^[Yy]$ ]]; then
    node src/config/init-db.js
    if [ $? -ne 0 ]; then
        echo "❌ 数据库初始化失败，请检查配置"
        exit 1
    fi
fi

echo ""
echo "============================================="
echo "   启动服务"
echo "============================================="
echo ""
echo "请选择启动模式:"
echo "1. 开发模式 (nodemon，自动重启)"
echo "2. 生产模式 (node)"
echo ""
read -p "请输入选项 [1-2]: " choice
echo ""

if [[ $choice == "1" ]]; then
    echo "🚀 启动开发服务器..."
    npm run dev
elif [[ $choice == "2" ]]; then
    echo "🚀 启动生产服务器..."
    npm start
else
    echo "❌ 无效选项"
    exit 1
fi
