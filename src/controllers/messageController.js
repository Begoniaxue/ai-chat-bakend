const { Conversation, Message } = require('../models');
const aiService = require('../services/aiService');
const { asyncHandler, sanitizeInput, calculateTokens } = require('../utils/helpers');
const {
  BadRequestError,
  NotFoundError,
} = require('../utils/errors');
const logger = require('../utils/logger');

const sendMessage = asyncHandler(async (req, res, next) => {
  const { conversation_id, content, stream = true, model, temperature, max_tokens } = req.body;

  if (!conversation_id) {
    return next(new BadRequestError('会话ID不能为空'));
  }

  if (!content || content.trim().length === 0) {
    return next(new BadRequestError('消息内容不能为空'));
  }

  if (content.length > 8000) {
    return next(new BadRequestError('消息内容不能超过8000个字符'));
  }

  const conversation = await Conversation.findOne({
    where: {
      id: conversation_id,
      user_id: req.user.id,
      status: 1,
    },
  });

  if (!conversation) {
    return next(new NotFoundError('会话不存在'));
  }

  const sanitizedContent = sanitizeInput(content.trim());

  const userMessage = await Message.create({
    user_id: req.user.id,
    conversation_id,
    role: 'user',
    content: sanitizedContent,
    status: 'success',
    tokens: calculateTokens(sanitizedContent),
  });

  logger.info('用户发送消息', {
    userId: req.user.id,
    conversationId: conversation_id,
    messageId: userMessage.id,
    contentLength: sanitizedContent.length,
    stream,
  });

  const historyMessages = await Message.findAll({
    where: {
      conversation_id,
      status: 'success',
    },
    attributes: ['role', 'content'],
    order: [['createdAt', 'ASC']],
  });

  const messages = aiService.buildMessages(historyMessages, '你是一个 helpful, creative, clever, and very friendly 的 AI 助手。');

  const aiOptions = {
    userId: req.user.id,
    conversationId: conversation_id,
    stream,
  };

  if (model) aiOptions.model = model;
  if (temperature !== undefined) aiOptions.temperature = parseFloat(temperature);
  if (max_tokens !== undefined) aiOptions.maxTokens = parseInt(max_tokens);

  if (stream) {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    });

    let aiMessageId = null;
    let fullContent = '';
    let totalTokens = 0;

    try {
      res.write(`data: ${JSON.stringify({
        type: 'start',
        user_message: {
          id: userMessage.id,
          role: 'user',
          content: sanitizedContent,
          created_at: userMessage.createdAt,
        },
      })}\n\n`);

      const aiMessage = await Message.create({
        user_id: req.user.id,
        conversation_id,
        role: 'assistant',
        content: '',
        status: 'sending',
      });
      aiMessageId = aiMessage.id;

      for await (const chunk of aiService.streamChatCompletion(messages, aiOptions)) {
        if (chunk.type === 'content') {
          fullContent += chunk.content;
          res.write(`data: ${JSON.stringify({
            type: 'content',
            content: chunk.content,
          })}\n\n`);
        } else if (chunk.type === 'done') {
          totalTokens = chunk.usage.totalTokens;
          res.write(`data: ${JSON.stringify({
            type: 'done',
            content: chunk.content,
            finish_reason: chunk.finishReason,
            usage: chunk.usage,
          })}\n\n`);
        }
      }

      await Message.update(
        {
          content: fullContent,
          status: 'success',
          tokens: totalTokens,
        },
        {
          where: { id: aiMessageId },
        }
      );

      logger.info('AI回复完成', {
        userId: req.user.id,
        conversationId: conversation_id,
        messageId: aiMessageId,
        contentLength: fullContent.length,
        tokens: totalTokens,
      });

      res.end();
    } catch (error) {
      logger.error('AI回复失败', {
        userId: req.user.id,
        conversationId: conversation_id,
        error: error.message,
      });

      if (aiMessageId) {
        await Message.update(
          {
            content: fullContent || '',
            status: 'failed',
            error_message: error.message,
          },
          {
            where: { id: aiMessageId },
          }
        );
      }

      res.write(`data: ${JSON.stringify({
        type: 'error',
        message: error.message || 'AI 回复失败',
      })}\n\n`);
      res.end();
    }
  } else {
    try {
      const result = await aiService.chatCompletion(messages, aiOptions);

      const aiMessage = await Message.create({
        user_id: req.user.id,
        conversation_id,
        role: 'assistant',
        content: result.content,
        status: 'success',
        tokens: result.usage.totalTokens,
      });

      logger.info('AI回复完成（非流式）', {
        userId: req.user.id,
        conversationId: conversation_id,
        messageId: aiMessage.id,
        contentLength: result.content.length,
        tokens: result.usage.totalTokens,
      });

      res.status(200).json({
        status: 'success',
        data: {
          user_message: {
            id: userMessage.id,
            role: 'user',
            content: sanitizedContent,
            status: userMessage.status,
            created_at: userMessage.createdAt,
          },
          ai_message: {
            id: aiMessage.id,
            role: 'assistant',
            content: aiMessage.content,
            status: aiMessage.status,
            tokens: aiMessage.tokens,
            created_at: aiMessage.createdAt,
          },
        },
      });
    } catch (error) {
      logger.error('AI回复失败（非流式）', {
        userId: req.user.id,
        conversationId: conversation_id,
        error: error.message,
      });

      next(error);
    }
  }
});

module.exports = {
  sendMessage,
};
