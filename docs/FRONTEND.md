# 前端对接示例

## 目录

1. [基础配置](#1-基础配置)
2. [封装 API 请求](#2-封装-api-请求)
3. [用户认证](#3-用户认证)
4. [会话管理](#4-会话管理)
5. [发送消息（流式 SSE）](#5-发送消息流式-sse)
6. [完整聊天组件示例（React）](#6-完整聊天组件示例react)
7. [完整聊天组件示例（Vue 3）](#7-完整聊天组件示例vue-3)
8. [原生 JavaScript 示例](#8-原生-javascript-示例)

---

## 1. 基础配置

```javascript
const API_BASE_URL = 'http://localhost:3000/api';

const getToken = () => localStorage.getItem('chat_token');
const setToken = (token) => localStorage.setItem('chat_token', token);
const removeToken = () => localStorage.removeItem('chat_token');
```

---

## 2. 封装 API 请求

```javascript
class ChatApi {
  constructor() {
    this.baseURL = API_BASE_URL;
  }

  async request(path, options = {}) {
    const token = getToken();
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config = {
      ...options,
      headers,
    };

    if (options.body && typeof options.body !== 'string') {
      config.body = JSON.stringify(options.body);
    }

    const response = await fetch(`${this.baseURL}${path}`, config);

    if (response.status === 401) {
      removeToken();
      window.location.href = '/login';
      throw new Error('登录已过期，请重新登录');
    }

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || '请求失败');
    }

    return data;
  }

  get(path, params = {}) {
    const searchParams = new URLSearchParams(params);
    const query = searchParams.toString();
    const fullPath = query ? `${path}?${query}` : path;
    return this.request(fullPath, { method: 'GET' });
  }

  post(path, data = {}) {
    return this.request(path, {
      method: 'POST',
      body: data,
    });
  }

  put(path, data = {}) {
    return this.request(path, {
      method: 'PUT',
      body: data,
    });
  }

  delete(path) {
    return this.request(path, { method: 'DELETE' });
  }

  stream(path, data = {}) {
    const token = getToken();
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    };

    const eventSource = new EventSourcePolyfill(`${this.baseURL}${path}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });

    return eventSource;
  }

  fetchStream(path, data = {}) {
    const token = getToken();
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    };

    return fetch(`${this.baseURL}${path}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
  }
}

const api = new ChatApi();
export default api;
```

> **注意**: 浏览器原生的 `EventSource` 只支持 GET 请求。要支持 POST 请求发送消息，需要使用 `@microsoft/fetch-event-source` 库或自己实现 fetch + ReadableStream。

---

## 3. 用户认证

```javascript
import api from './api';

export const authService = {
  async register(username, email, password) {
    const response = await api.post('/auth/register', {
      username,
      email,
      password,
    });
    setToken(response.data.token);
    return response.data;
  },

  async login(email, password) {
    const response = await api.post('/auth/login', {
      email,
      password,
    });
    setToken(response.data.token);
    return response.data;
  },

  async getCurrentUser() {
    const response = await api.get('/auth/me');
    return response.data.user;
  },

  logout() {
    removeToken();
  },

  isAuthenticated() {
    return !!getToken();
  },
};
```

**使用示例**:
```javascript
try {
  const data = await authService.login('test@example.com', '123456');
  console.log('登录成功:', data.user);
} catch (error) {
  console.error('登录失败:', error.message);
}
```

---

## 4. 会话管理

```javascript
import api from './api';

export const conversationService = {
  async createConversation(title = '新对话') {
    const response = await api.post('/conversations', { title });
    return response.data.conversation;
  },

  async getConversations(page = 1, page_size = 20) {
    const response = await api.get('/conversations', { page, page_size });
    return response.data;
  },

  async updateConversation(id, title) {
    const response = await api.put(`/conversations/${id}`, { title });
    return response.data.conversation;
  },

  async deleteConversation(id) {
    await api.delete(`/conversations/${id}`);
  },

  async getMessages(conversationId, page = 1, page_size = 50) {
    const response = await api.get(
      `/conversations/${conversationId}/messages`,
      { page, page_size }
    );
    return response.data;
  },
};
```

---

## 5. 发送消息（流式 SSE）

### 方法一：使用 fetch + ReadableStream（推荐）

```javascript
export const sendMessageStream = async (
  conversationId,
  content,
  options = {}
) => {
  const {
    onStart,
    onContent,
    onDone,
    onError,
    model,
    temperature,
    max_tokens,
  } = options;

  try {
    const response = await api.fetchStream('/messages', {
      conversation_id: conversationId,
      content,
      stream: true,
      model,
      temperature,
      max_tokens,
    });

    if (response.status === 401) {
      removeToken();
      window.location.href = '/login';
      throw new Error('登录已过期');
    }

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || '发送失败');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let fullContent = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;

        const data = line.slice(6);
        try {
          const parsed = JSON.parse(data);

          if (parsed.type === 'start') {
            onStart?.(parsed.user_message);
          } else if (parsed.type === 'content') {
            fullContent += parsed.content;
            onContent?.(parsed.content, fullContent);
          } else if (parsed.type === 'done') {
            onDone?.(parsed);
          } else if (parsed.type === 'error') {
            throw new Error(parsed.message);
          }
        } catch (e) {
          console.warn('解析SSE数据失败:', e, data);
        }
      }
    }

    return fullContent;
  } catch (error) {
    onError?.(error);
    throw error;
  }
};
```

### 方法二：使用 @microsoft/fetch-event-source

先安装依赖:
```bash
npm install @microsoft/fetch-event-source
```

```javascript
import { fetchEventSource } from '@microsoft/fetch-event-source';

export const sendMessageWithEventSource = async (
  conversationId,
  content,
  options = {}
) => {
  const { onStart, onContent, onDone, onError } = options;
  const token = getToken();

  let fullContent = '';

  await fetchEventSource(`${API_BASE_URL}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({
      conversation_id: conversationId,
      content,
      stream: true,
    }),
    onopen(response) {
      if (response.status === 401) {
        removeToken();
        window.location.href = '/login';
        throw new Error('登录已过期');
      }
      if (!response.ok) {
        throw new Error('请求失败');
      }
    },
    onmessage(event) {
      try {
        const data = JSON.parse(event.data);

        if (data.type === 'start') {
          onStart?.(data.user_message);
        } else if (data.type === 'content') {
          fullContent += data.content;
          onContent?.(data.content, fullContent);
        } else if (data.type === 'done') {
          onDone?.(data);
        } else if (data.type === 'error') {
          throw new Error(data.message);
        }
      } catch (e) {
        console.warn('解析失败:', e);
      }
    },
    onerror(error) {
      onError?.(error);
      throw error;
    },
    onclose() {
    },
  });

  return fullContent;
};
```

---

## 6. 完整聊天组件示例（React）

```jsx
import React, { useState, useRef, useEffect } from 'react';
import api, { sendMessageStream } from './api';
import { conversationService } from './conversationService';

function ChatApp() {
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const loadConversations = async () => {
    try {
      const data = await conversationService.getConversations();
      setConversations(data.conversations);
      if (data.conversations.length > 0 && !activeConversation) {
        selectConversation(data.conversations[0]);
      }
    } catch (error) {
      console.error('加载会话失败:', error);
    }
  };

  const selectConversation = async (conversation) => {
    setActiveConversation(conversation);
    try {
      const data = await conversationService.getMessages(conversation.id);
      setMessages(data.messages);
    } catch (error) {
      console.error('加载消息失败:', error);
    }
  };

  const createNewConversation = async () => {
    try {
      const conversation = await conversationService.createConversation();
      setConversations([conversation, ...conversations]);
      selectConversation(conversation);
      setMessages([]);
    } catch (error) {
      console.error('创建会话失败:', error);
    }
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading || !activeConversation) return;

    const userContent = inputValue.trim();
    setInputValue('');
    setIsLoading(true);

    let tempAiMessageId = Date.now();
    setMessages((prev) => [
      ...prev,
      { id: Date.now(), role: 'user', content: userContent, status: 'success' },
      { id: tempAiMessageId, role: 'assistant', content: '', status: 'sending' },
    ]);

    try {
      await sendMessageStream(activeConversation.id, userContent, {
        onStart: (userMessage) => {
        },
        onContent: (delta, fullContent) => {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === tempAiMessageId
                ? { ...msg, content: fullContent }
                : msg
            )
          );
        },
        onDone: (data) => {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === tempAiMessageId
                ? { ...msg, content: data.content, status: 'success', tokens: data.usage.totalTokens }
                : msg
            )
          );
          loadConversations();
        },
        onError: (error) => {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === tempAiMessageId
                ? { ...msg, content: '', status: 'failed', error_message: error.message }
                : msg
            )
          );
        },
      });
    } catch (error) {
      console.error('发送失败:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="chat-app">
      <div className="sidebar">
        <button onClick={createNewConversation} className="new-chat-btn">
          + 新建对话
        </button>
        <div className="conversation-list">
          {conversations.map((conv) => (
            <div
              key={conv.id}
              className={`conversation-item ${activeConversation?.id === conv.id ? 'active' : ''}`}
              onClick={() => selectConversation(conv)}
            >
              <div className="conversation-title">{conv.title}</div>
              {conv.last_message && (
                <div className="conversation-preview">{conv.last_message.content}</div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="chat-main">
        <div className="messages-container">
          {messages.map((msg) => (
            <div key={msg.id} className={`message ${msg.role}`}>
              <div className="message-avatar">
                {msg.role === 'user' ? 'U' : 'AI'}
              </div>
              <div className="message-content">
                {msg.status === 'failed' ? (
                  <span className="error">发送失败: {msg.error_message}</span>
                ) : (
                  msg.content || (msg.status === 'sending' ? '正在思考...' : '')
                )}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <div className="input-container">
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="输入消息..."
            disabled={isLoading}
            rows={1}
          />
          <button onClick={handleSendMessage} disabled={isLoading || !inputValue.trim()}>
            {isLoading ? '发送中...' : '发送'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ChatApp;
```

---

## 7. 完整聊天组件示例（Vue 3）

```vue
<template>
  <div class="chat-app">
    <div class="sidebar">
      <button @click="createNewConversation" class="new-chat-btn">
        + 新建对话
      </button>
      <div class="conversation-list">
        <div
          v-for="conv in conversations"
          :key="conv.id"
          :class="['conversation-item', { active: activeConversation?.id === conv.id }]"
          @click="selectConversation(conv)"
        >
          <div class="conversation-title">{{ conv.title }}</div>
          <div v-if="conv.last_message" class="conversation-preview">
            {{ conv.last_message.content }}
          </div>
        </div>
      </div>
    </div>

    <div class="chat-main">
      <div class="messages-container" ref="messagesContainer">
        <div
          v-for="msg in messages"
          :key="msg.id"
          :class="['message', msg.role]"
        >
          <div class="message-avatar">
            {{ msg.role === 'user' ? 'U' : 'AI' }}
          </div>
          <div class="message-content">
            <template v-if="msg.status === 'failed'">
              <span class="error">发送失败: {{ msg.error_message }}</span>
            </template>
            <template v-else>
              {{ msg.content || (msg.status === 'sending' ? '正在思考...' : '') }}
            </template>
          </div>
        </div>
      </div>

      <div class="input-container">
        <textarea
          v-model="inputValue"
          @keydown.enter.exact.prevent="handleSendMessage"
          placeholder="输入消息..."
          :disabled="isLoading"
          rows="1"
        ></textarea>
        <button
          @click="handleSendMessage"
          :disabled="isLoading || !inputValue.trim()"
        >
          {{ isLoading ? '发送中...' : '发送' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, nextTick, onMounted, watch } from 'vue';
import api, { sendMessageStream } from './api';
import { conversationService } from './conversationService';

const conversations = ref([]);
const activeConversation = ref(null);
const messages = ref([]);
const inputValue = ref('');
const isLoading = ref(false);
const messagesContainer = ref(null);

onMounted(() => {
  loadConversations();
});

watch(messages, () => {
  nextTick(() => {
    scrollToBottom();
  });
}, { deep: true });

const loadConversations = async () => {
  try {
    const data = await conversationService.getConversations();
    conversations.value = data.conversations;
    if (data.conversations.length > 0 && !activeConversation.value) {
      selectConversation(data.conversations[0]);
    }
  } catch (error) {
    console.error('加载会话失败:', error);
  }
};

const selectConversation = async (conversation) => {
  activeConversation.value = conversation;
  try {
    const data = await conversationService.getMessages(conversation.id);
    messages.value = data.messages;
  } catch (error) {
    console.error('加载消息失败:', error);
  }
};

const createNewConversation = async () => {
  try {
    const conversation = await conversationService.createConversation();
    conversations.value = [conversation, ...conversations.value];
    selectConversation(conversation);
    messages.value = [];
  } catch (error) {
    console.error('创建会话失败:', error);
  }
};

const handleSendMessage = async () => {
  if (!inputValue.value.trim() || isLoading.value || !activeConversation.value) return;

  const userContent = inputValue.value.trim();
  inputValue.value = '';
  isLoading.value = true;

  const tempAiMessageId = Date.now();
  messages.value = [
    ...messages.value,
    { id: Date.now(), role: 'user', content: userContent, status: 'success' },
    { id: tempAiMessageId, role: 'assistant', content: '', status: 'sending' },
  ];

  try {
    await sendMessageStream(activeConversation.value.id, userContent, {
      onContent: (delta, fullContent) => {
        messages.value = messages.value.map((msg) =>
          msg.id === tempAiMessageId
            ? { ...msg, content: fullContent }
            : msg
        );
      },
      onDone: (data) => {
        messages.value = messages.value.map((msg) =>
          msg.id === tempAiMessageId
            ? { ...msg, content: data.content, status: 'success', tokens: data.usage.totalTokens }
            : msg
        );
        loadConversations();
      },
      onError: (error) => {
        messages.value = messages.value.map((msg) =>
          msg.id === tempAiMessageId
            ? { ...msg, content: '', status: 'failed', error_message: error.message }
            : msg
        );
      },
    });
  } catch (error) {
    console.error('发送失败:', error);
  } finally {
    isLoading.value = false;
  }
};

const scrollToBottom = () => {
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight;
  }
};
</script>
```

---

## 8. 原生 JavaScript 示例

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AI Chat Demo</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    .chat-app { display: flex; height: 100vh; }
    .sidebar { width: 300px; background: #f0f0f0; padding: 20px; overflow-y: auto; }
    .new-chat-btn { width: 100%; padding: 10px; margin-bottom: 20px; cursor: pointer; }
    .conversation-item { padding: 10px; margin-bottom: 5px; cursor: pointer; border-radius: 5px; }
    .conversation-item:hover { background: #e0e0e0; }
    .conversation-item.active { background: #d0d0d0; }
    .chat-main { flex: 1; display: flex; flex-direction: column; }
    .messages-container { flex: 1; padding: 20px; overflow-y: auto; }
    .message { display: flex; margin-bottom: 20px; }
    .message.user { justify-content: flex-end; }
    .message-avatar { width: 40px; height: 40px; border-radius: 50%; background: #007bff; color: white; display: flex; align-items: center; justify-content: center; margin-right: 10px; }
    .message.user .message-avatar { background: #28a745; margin-right: 0; margin-left: 10px; }
    .message-content { max-width: 70%; padding: 10px 15px; background: #e9ecef; border-radius: 20px; }
    .message.user .message-content { background: #007bff; color: white; }
    .input-container { display: flex; padding: 20px; border-top: 1px solid #e0e0e0; }
    .input-container textarea { flex: 1; padding: 10px; border: 1px solid #e0e0e0; border-radius: 20px; resize: none; }
    .input-container button { margin-left: 10px; padding: 10px 20px; background: #007bff; color: white; border: none; border-radius: 20px; cursor: pointer; }
    .input-container button:disabled { background: #ccc; cursor: not-allowed; }
    .error { color: #dc3545; }
  </style>
</head>
<body>
  <div class="chat-app">
    <div class="sidebar">
      <button class="new-chat-btn" onclick="createNewConversation()">+ 新建对话</button>
      <div id="conversation-list" class="conversation-list"></div>
    </div>
    <div class="chat-main">
      <div id="messages-container" class="messages-container"></div>
      <div class="input-container">
        <textarea id="message-input" placeholder="输入消息..." onkeydown="handleKeyPress(event)"></textarea>
        <button id="send-btn" onclick="handleSendMessage()">发送</button>
      </div>
    </div>
  </div>

  <script>
    const API_BASE_URL = 'http://localhost:3000/api';
    const TOKEN_KEY = 'chat_token';

    const getToken = () => localStorage.getItem(TOKEN_KEY);
    const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);

    let conversations = [];
    let activeConversation = null;
    let messages = [];
    let isLoading = false;

    async function apiRequest(path, options = {}) {
      const token = getToken();
      const headers = {
        'Content-Type': 'application/json',
        ...options.headers,
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const config = {
        ...options,
        headers,
      };

      if (options.body && typeof options.body !== 'string') {
        config.body = JSON.stringify(options.body);
      }

      const response = await fetch(`${API_BASE_URL}${path}`, config);

      if (response.status === 401) {
        localStorage.removeItem(TOKEN_KEY);
        alert('登录已过期，请重新登录');
        throw new Error('登录已过期');
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || '请求失败');
      }

      return data;
    }

    async function login() {
      const email = prompt('请输入邮箱:');
      const password = prompt('请输入密码:');
      try {
        const data = await apiRequest('/auth/login', {
          method: 'POST',
          body: { email, password },
        });
        setToken(data.data.token);
        alert('登录成功');
        loadConversations();
      } catch (error) {
        alert('登录失败: ' + error.message);
      }
    }

    async function register() {
      const username = prompt('请输入用户名:');
      const email = prompt('请输入邮箱:');
      const password = prompt('请输入密码:');
      try {
        const data = await apiRequest('/auth/register', {
          method: 'POST',
          body: { username, email, password },
        });
        setToken(data.data.token);
        alert('注册成功');
        loadConversations();
      } catch (error) {
        alert('注册失败: ' + error.message);
      }
    }

    async function loadConversations() {
      if (!getToken()) {
        if (confirm('需要登录才能使用，是否登录？')) {
          login();
        }
        return;
      }
      try {
        const data = await apiRequest('/conversations', { method: 'GET' });
        conversations = data.data.conversations;
        renderConversations();
        if (conversations.length > 0 && !activeConversation) {
          selectConversation(conversations[0]);
        }
      } catch (error) {
        console.error('加载失败:', error);
      }
    }

    function renderConversations() {
      const container = document.getElementById('conversation-list');
      container.innerHTML = conversations.map(conv => `
        <div class="conversation-item ${activeConversation?.id === conv.id ? 'active' : ''}" onclick="selectConversation(${JSON.stringify(conv).replace(/"/g, '&quot;')})">
          <div class="conversation-title">${conv.title}</div>
          ${conv.last_message ? `<div class="conversation-preview">${conv.last_message.content}</div>` : ''}
        </div>
      `).join('');
    }

    async function createNewConversation() {
      try {
        const data = await apiRequest('/conversations', {
          method: 'POST',
          body: { title: '新对话' },
        });
        const conv = data.data.conversation;
        conversations = [conv, ...conversations];
        renderConversations();
        selectConversation(conv);
        messages = [];
        renderMessages();
      } catch (error) {
        alert('创建失败: ' + error.message);
      }
    }

    async function selectConversation(conv) {
      activeConversation = conv;
      renderConversations();
      try {
        const data = await apiRequest(`/conversations/${conv.id}/messages`, { method: 'GET' });
        messages = data.data.messages;
        renderMessages();
      } catch (error) {
        console.error('加载消息失败:', error);
      }
    }

    function renderMessages() {
      const container = document.getElementById('messages-container');
      container.innerHTML = messages.map(msg => `
        <div class="message ${msg.role}">
          <div class="message-avatar">${msg.role === 'user' ? 'U' : 'AI'}</div>
          <div class="message-content">
            ${msg.status === 'failed' ? `<span class="error">发送失败: ${msg.error_message}</span>` : 
              (msg.content || (msg.status === 'sending' ? '正在思考...' : ''))}
          </div>
        </div>
      `).join('');
      container.scrollTop = container.scrollHeight;
    }

    async function sendMessageStream(conversationId, content, callbacks) {
      const token = getToken();
      const response = await fetch(`${API_BASE_URL}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          conversation_id: conversationId,
          content,
          stream: true,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || '发送失败');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let fullContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const data = JSON.parse(line.slice(6));

          if (data.type === 'start') {
            callbacks.onStart?.(data.user_message);
          } else if (data.type === 'content') {
            fullContent += data.content;
            callbacks.onContent?.(data.content, fullContent);
          } else if (data.type === 'done') {
            callbacks.onDone?.(data);
          } else if (data.type === 'error') {
            throw new Error(data.message);
          }
        }
      }

      return fullContent;
    }

    async function handleSendMessage() {
      const input = document.getElementById('message-input');
      const sendBtn = document.getElementById('send-btn');

      if (!input.value.trim() || isLoading || !activeConversation) return;

      const userContent = input.value.trim();
      input.value = '';
      isLoading = true;
      sendBtn.disabled = true;

      const tempAiMessageId = Date.now();
      messages = [
        ...messages,
        { id: Date.now(), role: 'user', content: userContent, status: 'success' },
        { id: tempAiMessageId, role: 'assistant', content: '', status: 'sending' },
      ];
      renderMessages();

      try {
        await sendMessageStream(activeConversation.id, userContent, {
          onContent: (delta, fullContent) => {
            messages = messages.map(msg =>
              msg.id === tempAiMessageId ? { ...msg, content: fullContent } : msg
            );
            renderMessages();
          },
          onDone: (data) => {
            messages = messages.map(msg =>
              msg.id === tempAiMessageId
                ? { ...msg, content: data.content, status: 'success' }
                : msg
            );
            renderMessages();
            loadConversations();
          },
          onError: (error) => {
            messages = messages.map(msg =>
              msg.id === tempAiMessageId
                ? { ...msg, content: '', status: 'failed', error_message: error.message }
                : msg
            );
            renderMessages();
          },
        });
      } catch (error) {
        alert('发送失败: ' + error.message);
      } finally {
        isLoading = false;
        sendBtn.disabled = false;
      }
    }

    function handleKeyPress(event) {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        handleSendMessage();
      }
    }

    loadConversations();
  </script>
</body>
</html>
```

---

## 注意事项

1. **CORS 配置**: 生产环境请修改 `.env` 中的 `CORS_ORIGIN` 为你的前端域名，不要使用 `*`。

2. **Token 存储**: 
   - 生产环境建议使用 `httpOnly` cookie 存储 token，更安全
   - 前端本地存储存在 XSS 风险

3. **SSE 连接**:
   - 浏览器原生 `EventSource` 只支持 GET 请求
   - 推荐使用 `fetch` + `ReadableStream` 方式实现流式响应
   - 确保 Nginx/CDN 正确配置 SSE 相关头部

4. **心跳检测**: 对于长时间运行的对话，可以添加心跳机制保持连接。

5. **错误处理**: 所有 API 调用都应该有 try-catch 包裹，并给用户友好的错误提示。

6. **输入长度限制**: 前端也应该限制输入长度，避免不必要的请求失败。
