const { Conversation, Message } = require('../models');
const { asyncHandler, sanitizeInput } = require('../utils/helpers');
const {
  BadRequestError,
  NotFoundError,
  ForbiddenError,
} = require('../utils/errors');
const logger = require('../utils/logger');

const createConversation = asyncHandler(async (req, res, next) => {
  const { title = '新对话' } = req.body;

  if (title.length > 255) {
    return next(new BadRequestError('标题长度不能超过255个字符'));
  }

  const conversation = await Conversation.create({
    user_id: req.user.id,
    title: sanitizeInput(title),
  });

  logger.info('创建会话', {
    userId: req.user.id,
    conversationId: conversation.id,
    title: conversation.title,
  });

  res.status(201).json({
    status: 'success',
    data: {
      conversation: {
        id: conversation.id,
        title: conversation.title,
        created_at: conversation.createdAt,
        updated_at: conversation.updatedAt,
      },
    },
  });
});

const getConversations = asyncHandler(async (req, res, next) => {
  const { page = 1, page_size = 20 } = req.query;

  const pageNum = parseInt(page);
  const pageSize = Math.min(parseInt(page_size), 100);
  const offset = (pageNum - 1) * pageSize;

  const { count, rows } = await Conversation.findAndCountAll({
    where: {
      user_id: req.user.id,
      status: 1,
    },
    attributes: ['id', 'title', 'createdAt', 'updatedAt'],
    order: [['createdAt', 'DESC']],
    limit: pageSize,
    offset,
  });

  const conversationsWithLastMessage = await Promise.all(
    rows.map(async (conv) => {
      const lastMessage = await Message.findOne({
        where: {
          conversation_id: conv.id,
        },
        attributes: ['content', 'createdAt'],
        order: [['createdAt', 'DESC']],
      });

      return {
        id: conv.id,
        title: conv.title,
        last_message: lastMessage
          ? {
              content: lastMessage.content.substring(0, 50) + (lastMessage.content.length > 50 ? '...' : ''),
              created_at: lastMessage.createdAt,
            }
          : null,
        created_at: conv.createdAt,
        updated_at: conv.updatedAt,
      };
    })
  );

  res.status(200).json({
    status: 'success',
    data: {
      conversations: conversationsWithLastMessage,
      pagination: {
        total: count,
        page: pageNum,
        page_size: pageSize,
        total_pages: Math.ceil(count / pageSize),
      },
    },
  });
});

const updateConversation = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { title } = req.body;

  if (!title || title.length > 255) {
    return next(new BadRequestError('标题不能为空且长度不能超过255个字符'));
  }

  const conversation = await Conversation.findOne({
    where: {
      id,
      user_id: req.user.id,
      status: 1,
    },
  });

  if (!conversation) {
    return next(new NotFoundError('会话不存在'));
  }

  await conversation.update({
    title: sanitizeInput(title),
  });

  logger.info('更新会话标题', {
    userId: req.user.id,
    conversationId: id,
    newTitle: title,
  });

  res.status(200).json({
    status: 'success',
    data: {
      conversation: {
        id: conversation.id,
        title: conversation.title,
        created_at: conversation.createdAt,
        updated_at: conversation.updatedAt,
      },
    },
  });
});

const deleteConversation = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const conversation = await Conversation.findOne({
    where: {
      id,
      user_id: req.user.id,
      status: 1,
    },
  });

  if (!conversation) {
    return next(new NotFoundError('会话不存在'));
  }

  await conversation.destroy();

  logger.info('删除会话', {
    userId: req.user.id,
    conversationId: id,
  });

  res.status(200).json({
    status: 'success',
    message: '删除成功',
  });
});

const getConversationMessages = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { page = 1, page_size = 50 } = req.query;

  const conversation = await Conversation.findOne({
    where: {
      id,
      user_id: req.user.id,
      status: 1,
    },
  });

  if (!conversation) {
    return next(new NotFoundError('会话不存在'));
  }

  const pageNum = parseInt(page);
  const pageSize = Math.min(parseInt(page_size), 200);
  const offset = (pageNum - 1) * pageSize;

  const { count, rows } = await Message.findAndCountAll({
    where: {
      conversation_id: id,
    },
    attributes: ['id', 'role', 'content', 'status', 'tokens', 'createdAt'],
    order: [['createdAt', 'ASC']],
    limit: pageSize,
    offset,
  });

  res.status(200).json({
    status: 'success',
    data: {
      messages: rows,
      pagination: {
        total: count,
        page: pageNum,
        page_size: pageSize,
        total_pages: Math.ceil(count / pageSize),
      },
    },
  });
});

module.exports = {
  createConversation,
  getConversations,
  updateConversation,
  deleteConversation,
  getConversationMessages,
};
