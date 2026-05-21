require('dotenv').config();
const app = require('./app');
const logger = require('./src/utils/logger');

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  logger.info(`服务器启动成功`, {
    port: PORT,
    environment: process.env.NODE_ENV || 'development',
    url: `http://localhost:${PORT}`,
    apiBaseUrl: `http://localhost:${PORT}/api`,
  });

  console.log('');
  console.log('=============================================');
  console.log('   AI Chat Backend Server');
  console.log('=============================================');
  console.log(`   环境: ${process.env.NODE_ENV || 'development'}`);
  console.log(`   端口: ${PORT}`);
  console.log(`   地址: http://localhost:${PORT}`);
  console.log(`   API:  http://localhost:${PORT}/api`);
  console.log('=============================================');
  console.log('');
});

const gracefulShutdown = (signal) => {
  logger.info(`收到 ${signal} 信号，正在优雅关闭服务器...`);

  server.close((err) => {
    if (err) {
      logger.error('服务器关闭出错', { error: err.message });
      process.exit(1);
    }

    logger.info('服务器已成功关闭');
    process.exit(0);
  });

  setTimeout(() => {
    logger.error('强制关闭服务器（超时）');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

process.on('uncaughtException', (error) => {
  logger.error('未捕获的异常', {
    error: error.message,
    stack: error.stack,
  });
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('未处理的Promise拒绝', {
    reason: reason?.message || reason,
    stack: reason?.stack,
  });
  process.exit(1);
});

module.exports = server;
