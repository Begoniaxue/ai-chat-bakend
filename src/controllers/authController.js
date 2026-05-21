const { User } = require('../models');
const { hashPassword, comparePassword } = require('../utils/password');
const { generateToken } = require('../utils/jwt');
const { asyncHandler, sanitizeInput } = require('../utils/helpers');
const {
  BadRequestError,
  ConflictError,
  UnauthorizedError,
  NotFoundError,
} = require('../utils/errors');
const logger = require('../utils/logger');

const register = asyncHandler(async (req, res, next) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return next(new BadRequestError('用户名、邮箱和密码不能为空'));
  }

  if (username.length < 3 || username.length > 20) {
    return next(new BadRequestError('用户名长度必须在3-20个字符之间'));
  }

  if (password.length < 6) {
    return next(new BadRequestError('密码长度不能少于6位'));
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return next(new BadRequestError('邮箱格式不正确'));
  }

  const existingUser = await User.findOne({
    where: {
      username: sanitizeInput(username),
    },
  });

  if (existingUser) {
    return next(new ConflictError('用户名已存在'));
  }

  const existingEmail = await User.findOne({
    where: {
      email: sanitizeInput(email),
    },
  });

  if (existingEmail) {
    return next(new ConflictError('邮箱已被注册'));
  }

  const hashedPassword = await hashPassword(password);

  const user = await User.create({
    username: sanitizeInput(username),
    email: sanitizeInput(email),
    password: hashedPassword,
  });

  const token = generateToken({
    id: user.id,
    username: user.username,
    email: user.email,
  });

  logger.info('用户注册成功', {
    userId: user.id,
    username: user.username,
    email: user.email,
  });

  res.status(201).json({
    status: 'success',
    message: '注册成功',
    data: {
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        created_at: user.createdAt,
      },
    },
  });
});

const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return next(new BadRequestError('邮箱和密码不能为空'));
  }

  const user = await User.findOne({
    where: {
      email: sanitizeInput(email),
    },
  });

  if (!user) {
    return next(new UnauthorizedError('邮箱或密码错误'));
  }

  if (user.status !== 1) {
    return next(new UnauthorizedError('账号已被禁用'));
  }

  const isPasswordValid = await comparePassword(password, user.password);

  if (!isPasswordValid) {
    return next(new UnauthorizedError('邮箱或密码错误'));
  }

  const token = generateToken({
    id: user.id,
    username: user.username,
    email: user.email,
  });

  logger.info('用户登录成功', {
    userId: user.id,
    username: user.username,
    ip: req.ip,
  });

  res.status(200).json({
    status: 'success',
    message: '登录成功',
    data: {
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        created_at: user.createdAt,
      },
    },
  });
});

const getCurrentUser = asyncHandler(async (req, res, next) => {
  const user = await User.findByPk(req.user.id, {
    attributes: ['id', 'username', 'email', 'avatar', 'status', 'createdAt', 'updatedAt'],
  });

  if (!user) {
    return next(new NotFoundError('用户不存在'));
  }

  res.status(200).json({
    status: 'success',
    data: {
      user,
    },
  });
});

module.exports = {
  register,
  login,
  getCurrentUser,
};
