const { AppError } = require('../utils/errors');
const logger = require('../utils/logger');

const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;
  error.statusCode = err.statusCode || 500;
  error.status = err.status || 'error';

  logger.error('请求错误', {
    method: req.method,
    url: req.originalUrl,
    statusCode: error.statusCode,
    message: error.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    userId: req.user?.id,
    ip: req.ip,
  });

  if (err.name === 'SequelizeValidationError') {
    const errors = Object.values(err.errors).map((el) => el.message);
    const message = `参数验证失败: ${errors.join(', ')}`;
    error = new AppError(message, 400);
  }

  if (err.name === 'SequelizeUniqueConstraintError') {
    const errors = Object.values(err.errors).map((el) => el.message);
    const message = `数据已存在: ${errors.join(', ')}`;
    error = new AppError(message, 409);
  }

  if (err.name === 'SequelizeForeignKeyConstraintError') {
    const message = '关联数据不存在或操作不允许';
    error = new AppError(message, 400);
  }

  if (err.type === 'entity.too.large') {
    error = new AppError('请求体过大', 413);
  }

  if (err.code === 'LIMIT_FILE_SIZE') {
    error = new AppError('文件过大', 400);
  }

  if (process.env.NODE_ENV === 'development') {
    res.status(error.statusCode).json({
      status: error.status,
      message: error.message,
      stack: err.stack,
      error: err,
    });
  } else {
    if (error.statusCode === 500) {
      error.message = '服务器内部错误，请稍后重试';
    }

    res.status(error.statusCode).json({
      status: error.status,
      message: error.message,
    });
  }
};

module.exports = errorHandler;
