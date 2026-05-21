# AI Chat Backend

一个完整的 AI 对话后端服务，支持 OpenAI GPT 流式输出、JWT 认证、会话管理等功能。

## 功能特性

- ✅ 用户注册/登录（JWT 认证）
- ✅ 密码加密存储（bcrypt）
- ✅ 会话管理（创建、列表、重命名、删除）
- ✅ 消息管理（发送、列表、分页）
- ✅ OpenAI GPT 集成（支持 GPT-3.5/4）
- ✅ 流式输出（SSE，逐字返回）
- ✅ 上下文关联（自动携带历史消息）
- ✅ 错误重试机制
- ✅ 请求限流保护
- ✅ XSS 防护
- ✅ SQL 注入防护（Sequelize ORM）
- ✅ 结构化日志
- ✅ 完善的错误处理

---

## 技术栈

- **框架**: Express.js 4.x
- **数据库**: MySQL 8.x
- **ORM**: Sequelize 6.x
- **AI SDK**: OpenAI 官方 SDK v4
- **认证**: JWT (jsonwebtoken)
- **密码加密**: bcryptjs
- **限流**: express-rate-limit
- **CORS**: cors
- **XSS 防护**: xss-clean

---

## 项目结构

```
ai-chat-backen/
├── app.js                      # Express 应用主文件
├── server.js                   # 服务器启动文件
├── package.json                # 项目依赖
├── .env                        # 环境变量（需配置）
├── .env.example                # 环境变量示例
├── .gitignore                  # Git 忽略文件
├── start.sh                    # 启动脚本（macOS/Linux）
├── start.bat                   # 启动脚本（Windows）
├── docs/
│   ├── API.md                  # 接口文档
│   └── FRONTEND.md             # 前端对接示例
└── src/
    ├── config/
    │   ├── database.js         # 数据库配置
    │   └── init-db.js          # 数据库初始化脚本
    ├── models/
    │   ├── index.js            # 模型关联
    │   ├── User.js             # 用户模型
    │   ├── Conversation.js     # 会话模型
    │   └── Message.js          # 消息模型
    ├── controllers/
    │   ├── authController.js   # 认证控制器
    │   ├── conversationController.js  # 会话控制器
    │   └── messageController.js       # 消息控制器
    ├── routes/
    │   ├── index.js            # 路由入口
    │   ├── authRoutes.js       # 认证路由
    │   ├── conversationRoutes.js  # 会话路由
    │   └── messageRoutes.js       # 消息路由
    ├── middleware/
    │   ├── auth.js             # JWT 认证中间件
    │   ├── errorHandler.js     # 全局错误处理
    │   ├── notFound.js         # 404 处理
    │   ├── rateLimiter.js      # 限流中间件
    │   └── requestLogger.js    # 请求日志中间件
    ├── services/
    │   └── aiService.js        # AI 服务（OpenAI 集成）
    └── utils/
        ├── errors.js           # 自定义错误类
        ├── password.js         # 密码加密工具
        ├── jwt.js              # JWT 工具
        ├── logger.js           # 日志工具
        └── helpers.js          # 通用工具函数
```

---

## 数据库表结构

### users 表

| 字段 | 类型 | 说明 | 约束 |
|------|------|------|------|
| id | BIGINT UNSIGNED | 主键 | PRIMARY KEY, AUTO_INCREMENT |
| username | VARCHAR(50) | 用户名 | UNIQUE, NOT NULL |
| email | VARCHAR(100) | 邮箱 | UNIQUE, NOT NULL |
| password | VARCHAR(255) | 密码（bcrypt加密） | NOT NULL |
| avatar | VARCHAR(255) | 头像URL | NULL |
| status | TINYINT | 状态 | DEFAULT 1 (1-正常, 0-禁用) |
| created_at | DATETIME | 创建时间 | DEFAULT CURRENT_TIMESTAMP |
| updated_at | DATETIME | 更新时间 | DEFAULT CURRENT_TIMESTAMP ON UPDATE |
| deleted_at | DATETIME | 删除时间（软删除） | NULL |

### conversations 表

| 字段 | 类型 | 说明 | 约束 |
|------|------|------|------|
| id | BIGINT UNSIGNED | 主键 | PRIMARY KEY, AUTO_INCREMENT |
| user_id | BIGINT UNSIGNED | 用户ID | NOT NULL, FOREIGN KEY |
| title | VARCHAR(255) | 会话标题 | DEFAULT '新对话' |
| status | TINYINT | 状态 | DEFAULT 1 (1-正常, 0-删除) |
| created_at | DATETIME | 创建时间 | DEFAULT CURRENT_TIMESTAMP |
| updated_at | DATETIME | 更新时间 | DEFAULT CURRENT_TIMESTAMP ON UPDATE |
| deleted_at | DATETIME | 删除时间（软删除） | NULL |

### messages 表

| 字段 | 类型 | 说明 | 约束 |
|------|------|------|------|
| id | BIGINT UNSIGNED | 主键 | PRIMARY KEY, AUTO_INCREMENT |
| user_id | BIGINT UNSIGNED | 用户ID | NOT NULL, FOREIGN KEY |
| conversation_id | BIGINT UNSIGNED | 会话ID | NOT NULL, FOREIGN KEY |
| role | ENUM | 角色 | NOT NULL (user/assistant/system) |
| content | TEXT | 消息内容 | NOT NULL |
| status | ENUM | 状态 | DEFAULT 'success' (sending/success/failed) |
| error_message | VARCHAR(500) | 错误信息 | NULL |
| tokens | INT | 消耗token数 | DEFAULT 0 |
| created_at | DATETIME | 创建时间 | DEFAULT CURRENT_TIMESTAMP |
| updated_at | DATETIME | 更新时间 | DEFAULT CURRENT_TIMESTAMP ON UPDATE |

---

## 快速开始

### 前置要求

- Node.js >= 16.0.0
- MySQL >= 8.0
- OpenAI API Key

### 方式一：使用启动脚本（推荐）

#### macOS / Linux

```bash
./start.sh
```

#### Windows

```bash
start.bat
```

脚本会自动完成以下步骤：
1. 检查并创建 .env 文件
2. 检查 Node.js 版本
3. 安装依赖
4. 初始化数据库
5. 启动服务

### 方式二：手动安装

#### 1. 克隆项目

```bash
cd ai-chat-backen
```

#### 2. 安装依赖

```bash
npm install
```

#### 3. 配置环境变量

复制 `.env.example` 为 `.env` 并修改配置：

```bash
cp .env.example .env
```

编辑 `.env` 文件：

```dotenv
# 服务端口
PORT=3000

# 运行环境
NODE_ENV=development

# 数据库配置
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=root
DB_NAME=ai_chat

# JWT 配置
JWT_SECRET=your_jwt_secret_key_here_make_it_very_long_and_secure
JWT_EXPIRES_IN=7d

# OpenAI 配置
OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
OPENAI_MODEL=gpt-3.5-turbo
OPENAI_TEMPERATURE=0.7
OPENAI_MAX_TOKENS=2000
OPENAI_TIMEOUT=60000

# 限流配置
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# 日志级别 (debug, info, warn, error)
LOG_LEVEL=info
```

#### 4. 创建数据库

在 MySQL 中创建数据库：

```sql
CREATE DATABASE ai_chat CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

#### 5. 初始化数据库表

```bash
npm run init-db
```

#### 6. 启动服务

**开发模式（自动重启）**:
```bash
npm run dev
```

**生产模式**:
```bash
npm start
```

#### 7. 验证服务

访问健康检查接口：

```bash
curl http://localhost:3000/api/health
```

预期响应：
```json
{
  "status": "success",
  "message": "AI Chat Backend is running",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

---

## API 接口

完整接口文档请查看 [docs/API.md](docs/API.md)

### 核心接口列表

| 方法 | 路径 | 说明 | 认证 |
|------|------|------|------|
| POST | `/api/auth/register` | 用户注册 | 否 |
| POST | `/api/auth/login` | 用户登录 | 否 |
| GET | `/api/auth/me` | 获取当前用户 | 是 |
| POST | `/api/conversations` | 创建会话 | 是 |
| GET | `/api/conversations` | 获取会话列表 | 是 |
| PUT | `/api/conversations/:id` | 更新会话标题 | 是 |
| DELETE | `/api/conversations/:id` | 删除会话 | 是 |
| GET | `/api/conversations/:id/messages` | 获取会话消息 | 是 |
| POST | `/api/messages` | 发送消息（流式） | 是 |
| GET | `/api/health` | 健康检查 | 否 |

### 快速测试

#### 1. 注册用户

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "123456"
  }'
```

#### 2. 登录获取 Token

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "123456"
  }'
```

#### 3. 创建会话

```bash
curl -X POST http://localhost:3000/api/conversations \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "title": "我的第一个对话"
  }'
```

#### 4. 发送消息（流式）

使用浏览器或支持 SSE 的客户端测试：

```javascript
const response = await fetch('http://localhost:3000/api/messages', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer YOUR_TOKEN',
  },
  body: JSON.stringify({
    conversation_id: 1,
    content: '你好，请介绍一下自己',
    stream: true,
  }),
});

const reader = response.body.getReader();
const decoder = new TextDecoder();

while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  
  const text = decoder.decode(value);
  console.log('Received:', text);
}
```

---

## 前端对接

完整前端对接示例请查看 [docs/FRONTEND.md](docs/FRONTEND.md)

包含以下内容：
- API 请求封装
- 用户认证示例
- 会话管理示例
- 流式消息发送（SSE）
- React 完整组件示例
- Vue 3 完整组件示例
- 原生 JavaScript 示例

---

## 部署指南

### 生产环境配置

#### 1. 环境变量

```dotenv
NODE_ENV=production
CORS_ORIGIN=https://your-frontend-domain.com
JWT_SECRET=your_very_long_and_secure_secret_key
LOG_LEVEL=warn
```

#### 2. 使用 PM2 管理进程

```bash
# 安装 PM2
npm install -g pm2

# 启动服务
pm2 start server.js --name ai-chat-backend

# 查看状态
pm2 status

# 查看日志
pm2 logs ai-chat-backend

# 重启
pm2 restart ai-chat-backend

# 设置开机自启
pm2 startup
pm2 save
```

#### 3. 使用 Nginx 反向代理

```nginx
server {
    listen 80;
    server_name your-api-domain.com;

    # SSE 相关配置
    proxy_buffering off;
    proxy_cache off;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # SSE 超时设置
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
    }
}
```

#### 4. 配置 HTTPS（使用 Let's Encrypt）

```bash
# 安装 certbot
sudo apt install certbot python3-certbot-nginx

# 获取证书
sudo certbot --nginx -d your-api-domain.com

# 自动续期
sudo certbot renew --dry-run
```

### Docker 部署（可选）

创建 `Dockerfile`:

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

EXPOSE 3000

CMD ["node", "server.js"]
```

创建 `docker-compose.yml`:

```yaml
version: '3.8'

services:
  mysql:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: root
      MYSQL_DATABASE: ai_chat
    volumes:
      - mysql_data:/var/lib/mysql
    ports:
      - "3306:3306"
    restart: unless-stopped

  app:
    build: .
    environment:
      NODE_ENV: production
      DB_HOST: mysql
      DB_PORT: 3306
      DB_USER: root
      DB_PASSWORD: root
      DB_NAME: ai_chat
      JWT_SECRET: your_jwt_secret
      OPENAI_API_KEY: your_openai_key
      CORS_ORIGIN: https://your-domain.com
    ports:
      - "3000:3000"
    depends_on:
      - mysql
    restart: unless-stopped

volumes:
  mysql_data:
```

---

## 安全建议

1. **JWT Secret**: 必须使用足够长且随机的字符串，建议 32 字符以上
2. **HTTPS**: 生产环境必须使用 HTTPS
3. **CORS**: 不要使用 `*` 通配符，指定具体的前端域名
4. **数据库密码**: 使用强密码，不要使用 root 用户连接
5. **API 密钥**: 不要将 OpenAI API Key 提交到代码仓库
6. **输入验证**: 所有用户输入都已在服务端做了验证和清洗
7. **限流**: 已配置接口限流，可根据实际情况调整
8. **日志**: 生产环境建议将日志输出到文件或日志服务

---

## 常见问题

### 1. 连接数据库失败

- 检查 MySQL 服务是否启动
- 检查数据库配置是否正确
- 确认数据库用户权限

### 2. OpenAI API 调用失败

- 检查 API Key 是否正确
- 检查网络连接（可能需要代理）
- 检查账户余额

### 3. SSE 流式输出不工作

- 确认反向代理（Nginx）已关闭 buffering
- 检查响应头是否正确设置
- 确认没有防火墙或 CDN 截断长连接

### 4. Token 验证失败

- 确认请求头格式：`Authorization: Bearer <token>`
- 检查 JWT_SECRET 是否一致
- 确认 Token 未过期

---

## 注意事项

1. **开发环境**: `NODE_ENV=development` 时会自动同步数据库表结构（alter），生产环境请设置为 `production`
2. **软删除**: 用户和会话使用软删除，数据不会真正从数据库删除
3. **消息长度**: 单条消息最大支持 8000 字符
4. **上下文长度**: 超过模型上下文限制会报错，请新建对话
5. **错误重试**: OpenAI 调用失败会自动重试最多 3 次
6. **速率限制**: 触发 OpenAI 速率限制会自动等待后重试

---

## 许可证

MIT License
