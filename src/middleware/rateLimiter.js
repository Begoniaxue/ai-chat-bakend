const rateLimit = require('express-rate-limit');
const { TooManyRequestsError } = require('../utils/errors');

const createRateLimiter = (
  windowMs = 15 * 60 * 1000,
  max = 100,
  message = '请求过于频繁，请稍后再试'
) => {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res, next) => {
      next(new TooManyRequestsError(message));
    },
    keyGenerator: (req) => {
      return req.ip;
    },
  });
};

const authLimiter = createRateLimiter(
  15 * 60 * 1000,
  10,
  '登录/注册请求过于频繁，请15分钟后再试'
);

const apiLimiter = createRateLimiter(
  parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  '请求过于频繁，请稍后再试'
);

const messageLimiter = createRateLimiter(
  60 * 1000,
  20,
  '发送消息过于频繁，请稍后再试'
);

module.exports = {
  createRateLimiter,
  authLimiter,
  apiLimiter,
  messageLimiter,
};
