const { verifyToken } = require('../utils/jwt');
const { UnauthorizedError, ForbiddenError } = require('../utils/errors');
const { asyncHandler } = require('../utils/helpers');
const { User } = require('../models');

const authMiddleware = asyncHandler(async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (!token) {
    return next(new UnauthorizedError('请先登录'));
  }

  try {
    const decoded = verifyToken(token);

    const user = await User.findByPk(decoded.id, {
      attributes: ['id', 'username', 'email', 'avatar', 'status', 'createdAt'],
    });

    if (!user) {
      return next(new UnauthorizedError('用户不存在'));
    }

    if (user.status !== 1) {
      return next(new ForbiddenError('账号已被禁用'));
    }

    req.user = user;
    req.token = token;
    next();
  } catch (error) {
    return next(new UnauthorizedError(error.message || 'Token无效或已过期'));
  }
});

module.exports = authMiddleware;
