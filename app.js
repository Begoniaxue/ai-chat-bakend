require('dotenv').config();
const express = require('express');
const cors = require('cors');
const xss = require('xss-clean');

const routes = require('./src/routes');
const { sequelize, testConnection } = require('./src/config/database');
const errorHandler = require('./src/middleware/errorHandler');
const notFoundHandler = require('./src/middleware/notFound');
const requestLogger = require('./src/middleware/requestLogger');
const { apiLimiter } = require('./src/middleware/rateLimiter');
const logger = require('./src/utils/logger');

const app = express();

app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  maxAge: 86400,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use(xss());

app.use(requestLogger);

app.use('/api', apiLimiter, routes);

app.use(notFoundHandler);

app.use(errorHandler);

const initApp = async () => {
  try {
    logger.info('正在初始化应用...');

    await testConnection();

    await sequelize.sync({
      alter: process.env.NODE_ENV === 'development',
      force: false,
    });
    logger.info('数据库模型同步完成');

    logger.info('应用初始化完成');
  } catch (error) {
    logger.error('应用初始化失败', { error: error.message });
    process.exit(1);
  }
};

initApp();

module.exports = app;
