const OpenAI = require('openai');
require('dotenv').config();
const logger = require('../utils/logger');
const { delay, calculateTokens } = require('../utils/helpers');
const { InternalServerError, BadRequestError } = require('../utils/errors');

class AIService {
  constructor() {
    this.client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      timeout: parseInt(process.env.OPENAI_TIMEOUT) || 60000,
    });
    this.model = process.env.OPENAI_MODEL || 'gpt-3.5-turbo';
    this.temperature = parseFloat(process.env.OPENAI_TEMPERATURE) || 0.7;
    this.maxTokens = parseInt(process.env.OPENAI_MAX_TOKENS) || 2000;
    this.maxRetries = 3;
    this.retryDelay = 1000;
  }

  async callWithRetry(messages, options = {}) {
    const {
      model = this.model,
      temperature = this.temperature,
      maxTokens = this.maxTokens,
      stream = false,
      userId = null,
      conversationId = null,
    } = options;

    const startTime = Date.now();
    let lastError = null;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        logger.info('调用 OpenAI API', {
          attempt,
          userId,
          conversationId,
          model,
          messageCount: messages.length,
          stream,
        });

        const response = await this.client.chat.completions.create({
          model,
          messages,
          temperature,
          max_tokens: maxTokens,
          stream,
        });

        const duration = Date.now() - startTime;
        logger.info('OpenAI API 调用成功', {
          attempt,
          durationMs: duration,
          userId,
          conversationId,
          model,
          stream,
        });

        return response;
      } catch (error) {
        lastError = error;
        const duration = Date.now() - startTime;

        logger.warn('OpenAI API 调用失败', {
          attempt,
          durationMs: duration,
          userId,
          conversationId,
          error: error.message,
          status: error.status,
          code: error.code,
        });

        if (attempt < this.maxRetries) {
          if (error.status === 429) {
            const retryAfter = parseInt(error.headers?.['retry-after']) || 5;
            logger.warn(`触发速率限制，等待 ${retryAfter} 秒后重试`, {
              userId,
              conversationId,
              retryAfter,
            });
            await delay(retryAfter * 1000);
          } else if (error.status >= 500) {
            const waitTime = this.retryDelay * Math.pow(2, attempt - 1);
            logger.warn(`服务器错误，${waitTime}ms 后重试`, {
              userId,
              conversationId,
              waitTime,
            });
            await delay(waitTime);
          } else if (error.status === 401) {
            throw new BadRequestError('OpenAI API Key 无效');
          } else if (error.status === 400 && error.code === 'context_length_exceeded') {
            throw new BadRequestError('对话内容过长，请新建对话');
          } else {
            throw new BadRequestError(error.message || 'AI 服务调用失败');
          }
        }
      }
    }

    logger.error('OpenAI API 调用最终失败', {
      userId,
      conversationId,
      error: lastError?.message,
      retries: this.maxRetries,
    });

    throw new InternalServerError(
      'AI 服务暂时不可用，请稍后重试'
    );
  }

  async chatCompletion(messages, options = {}) {
    const response = await this.callWithRetry(messages, {
      ...options,
      stream: false,
    });

    const content = response.choices[0]?.message?.content || '';
    const usage = response.usage || {};

    return {
      content,
      role: 'assistant',
      usage: {
        promptTokens: usage.prompt_tokens || calculateTokens(JSON.stringify(messages)),
        completionTokens: usage.completion_tokens || calculateTokens(content),
        totalTokens: usage.total_tokens || 0,
      },
    };
  }

  async *streamChatCompletion(messages, options = {}) {
    const { userId = null, conversationId = null } = options;

    const stream = await this.callWithRetry(messages, {
      ...options,
      stream: true,
    });

    let fullContent = '';

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content || '';
      if (delta) {
        fullContent += delta;
        yield {
          type: 'content',
          content: delta,
        };
      }

      if (chunk.choices[0]?.finish_reason) {
        yield {
          type: 'done',
          content: fullContent,
          finishReason: chunk.choices[0].finish_reason,
          usage: {
            promptTokens: calculateTokens(JSON.stringify(messages)),
            completionTokens: calculateTokens(fullContent),
            totalTokens: calculateTokens(JSON.stringify(messages)) + calculateTokens(fullContent),
          },
        };
      }
    }

    logger.info('流式响应完成', {
      userId,
      conversationId,
      contentLength: fullContent.length,
      tokens: calculateTokens(fullContent),
    });
  }

  buildMessages(conversationHistory, systemPrompt = null) {
    const messages = [];

    if (systemPrompt) {
      messages.push({
        role: 'system',
        content: systemPrompt,
      });
    }

    for (const msg of conversationHistory) {
      if (msg.role === 'user' || msg.role === 'assistant' || msg.role === 'system') {
        messages.push({
          role: msg.role,
          content: msg.content,
        });
      }
    }

    return messages;
  }
}

module.exports = new AIService();
