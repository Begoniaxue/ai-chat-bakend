# AI Chat Backend API 文档

## 基础信息

- **Base URL**: `http://localhost:3000/api`
- **Content-Type**: `application/json`
- **认证方式**: Bearer Token (JWT)

---

## 通用响应格式

### 成功响应
```json
{
  "status": "success",
  "message": "操作成功",
  "data": {}
}
```

### 错误响应
```json
{
  "status": "fail",
  "message": "错误信息"
}
```

### 分页响应
```json
{
  "status": "success",
  "data": {
    "items": [],
    "pagination": {
      "total": 100,
      "page": 1,
      "page_size": 20,
      "total_pages": 5
    }
  }
}
```

---

## 1. 认证接口

### 1.1 用户注册

**接口**: `POST /api/auth/register`

**限流**: 15分钟10次

**请求参数**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| username | string | 是 | 用户名(3-20字符) |
| email | string | 是 | 邮箱 |
| password | string | 是 | 密码(最少6位) |

**请求示例**:
```json
{
  "username": "testuser",
  "email": "test@example.com",
  "password": "123456"
}
```

**成功响应** (201):
```json
{
  "status": "success",
  "message": "注册成功",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "username": "testuser",
      "email": "test@example.com",
      "avatar": null,
      "created_at": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

**错误响应**:
- 400: 参数错误
- 409: 用户名或邮箱已存在

---

### 1.2 用户登录

**接口**: `POST /api/auth/login`

**限流**: 15分钟10次

**请求参数**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| email | string | 是 | 邮箱 |
| password | string | 是 | 密码 |

**请求示例**:
```json
{
  "email": "test@example.com",
  "password": "123456"
}
```

**成功响应** (200):
```json
{
  "status": "success",
  "message": "登录成功",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "username": "testuser",
      "email": "test@example.com",
      "avatar": null,
      "created_at": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

**错误响应**:
- 400: 参数错误
- 401: 邮箱或密码错误
- 403: 账号已被禁用

---

### 1.3 获取当前用户信息

**接口**: `GET /api/auth/me`

**Header**: `Authorization: Bearer <token>`

**成功响应** (200):
```json
{
  "status": "success",
  "data": {
    "user": {
      "id": 1,
      "username": "testuser",
      "email": "test@example.com",
      "avatar": null,
      "status": 1,
      "created_at": "2024-01-01T00:00:00.000Z",
      "updated_at": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

**错误响应**:
- 401: Token无效或已过期

---

## 2. 会话接口

### 2.1 创建会话

**接口**: `POST /api/conversations`

**Header**: `Authorization: Bearer <token>`

**请求参数**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| title | string | 否 | 会话标题，默认"新对话" |

**请求示例**:
```json
{
  "title": "我的第一个对话"
}
```

**成功响应** (201):
```json
{
  "status": "success",
  "data": {
    "conversation": {
      "id": 1,
      "title": "我的第一个对话",
      "created_at": "2024-01-01T00:00:00.000Z",
      "updated_at": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

---

### 2.2 获取会话列表

**接口**: `GET /api/conversations`

**Header**: `Authorization: Bearer <token>`

**查询参数**:
| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| page | number | 否 | 1 | 页码 |
| page_size | number | 否 | 20 | 每页数量(最大100) |

**成功响应** (200):
```json
{
  "status": "success",
  "data": {
    "conversations": [
      {
        "id": 1,
        "title": "我的第一个对话",
        "last_message": {
          "content": "你好，我是AI助手...",
          "created_at": "2024-01-01T00:00:00.000Z"
        },
        "created_at": "2024-01-01T00:00:00.000Z",
        "updated_at": "2024-01-01T00:00:00.000Z"
      }
    ],
    "pagination": {
      "total": 1,
      "page": 1,
      "page_size": 20,
      "total_pages": 1
    }
  }
}
```

---

### 2.3 更新会话标题

**接口**: `PUT /api/conversations/:id`

**Header**: `Authorization: Bearer <token>`

**URL参数**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | number | 是 | 会话ID |

**请求参数**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| title | string | 是 | 新标题 |

**请求示例**:
```json
{
  "title": "新标题"
}
```

**成功响应** (200):
```json
{
  "status": "success",
  "data": {
    "conversation": {
      "id": 1,
      "title": "新标题",
      "created_at": "2024-01-01T00:00:00.000Z",
      "updated_at": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

**错误响应**:
- 404: 会话不存在

---

### 2.4 删除会话

**接口**: `DELETE /api/conversations/:id`

**Header**: `Authorization: Bearer <token>`

**URL参数**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | number | 是 | 会话ID |

**成功响应** (200):
```json
{
  "status": "success",
  "message": "删除成功"
}
```

---

### 2.5 获取会话消息列表

**接口**: `GET /api/conversations/:id/messages`

**Header**: `Authorization: Bearer <token>`

**URL参数**:
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | number | 是 | 会话ID |

**查询参数**:
| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| page | number | 否 | 1 | 页码 |
| page_size | number | 否 | 50 | 每页数量(最大200) |

**成功响应** (200):
```json
{
  "status": "success",
  "data": {
    "messages": [
      {
        "id": 1,
        "role": "user",
        "content": "你好",
        "status": "success",
        "tokens": 5,
        "created_at": "2024-01-01T00:00:00.000Z"
      },
      {
        "id": 2,
        "role": "assistant",
        "content": "你好！有什么可以帮助你的？",
        "status": "success",
        "tokens": 15,
        "created_at": "2024-01-01T00:00:01.000Z"
      }
    ],
    "pagination": {
      "total": 2,
      "page": 1,
      "page_size": 50,
      "total_pages": 1
    }
  }
}
```

---

## 3. 消息接口

### 3.1 发送消息（流式响应）

**接口**: `POST /api/messages`

**Header**: `Authorization: Bearer <token>`

**限流**: 1分钟20次

**请求参数**:
| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| conversation_id | number | 是 | - | 会话ID |
| content | string | 是 | - | 消息内容 |
| stream | boolean | 否 | true | 是否流式输出 |
| model | string | 否 | gpt-3.5-turbo | AI模型 |
| temperature | number | 否 | 0.7 | 温度(0-1) |
| max_tokens | number | 否 | 2000 | 最大token数 |

**请求示例**:
```json
{
  "conversation_id": 1,
  "content": "你好，请介绍一下自己",
  "stream": true,
  "model": "gpt-3.5-turbo",
  "temperature": 0.7,
  "max_tokens": 1000
}
```

---

#### 流式响应 (stream=true)

**Content-Type**: `text/event-stream`

响应格式为 Server-Sent Events (SSE)，每行以 `data: ` 开头，以空行结束。

**事件1 - 开始**:
```
data: {"type":"start","user_message":{"id":1,"role":"user","content":"你好","created_at":"2024-01-01T00:00:00.000Z"}}

```

**事件2 - 内容片段** (多次发送):
```
data: {"type":"content","content":"你"}

data: {"type":"content","content":"好"}

data: {"type":"content","content":"！"}
```

**事件3 - 完成**:
```
data: {"type":"done","content":"你好！我是AI助手...","finish_reason":"stop","usage":{"promptTokens":50,"completionTokens":30,"totalTokens":80}}

```

**事件4 - 错误**:
```
data: {"type":"error","message":"AI服务暂时不可用"}

```

---

#### 非流式响应 (stream=false)

**成功响应** (200):
```json
{
  "status": "success",
  "data": {
    "user_message": {
      "id": 1,
      "role": "user",
      "content": "你好",
      "status": "success",
      "created_at": "2024-01-01T00:00:00.000Z"
    },
    "ai_message": {
      "id": 2,
      "role": "assistant",
      "content": "你好！有什么可以帮助你的？",
      "status": "success",
      "tokens": 15,
      "created_at": "2024-01-01T00:00:01.000Z"
    }
  }
}
```

---

## 4. 健康检查

**接口**: `GET /api/health`

**成功响应** (200):
```json
{
  "status": "success",
  "message": "AI Chat Backend is running",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

---

## 错误码说明

| 状态码 | 说明 |
|--------|------|
| 200 | 成功 |
| 201 | 创建成功 |
| 400 | 请求参数错误 |
| 401 | 未授权/Token无效 |
| 403 | 禁止访问/权限不足 |
| 404 | 资源不存在 |
| 409 | 资源冲突 |
| 413 | 请求体过大 |
| 429 | 请求过于频繁 |
| 500 | 服务器内部错误 |
