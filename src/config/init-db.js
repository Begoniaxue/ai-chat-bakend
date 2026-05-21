require('dotenv').config();
const mysql = require('mysql2/promise');
const { sequelize, testConnection } = require('./database');
const { User, Conversation, Message } = require('../models');

const createDatabase = async () => {
  try {
    console.log('正在检查/创建数据库...');

    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
    });

    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );

    console.log(`✅ 数据库 ${process.env.DB_NAME} 已就绪`);

    await connection.end();
  } catch (error) {
    console.error('创建数据库失败:', error.message);
    console.log('');
    console.log('请检查以下配置是否正确:');
    console.log(`  DB_HOST: ${process.env.DB_HOST}`);
    console.log(`  DB_PORT: ${process.env.DB_PORT}`);
    console.log(`  DB_USER: ${process.env.DB_USER}`);
    console.log(`  DB_PASSWORD: ${process.env.DB_PASSWORD ? '***' : '(空)'}`);
    console.log('');
    console.log('确保 MySQL 服务已启动，并且用户有创建数据库的权限');
    process.exit(1);
  }
};

const initDatabase = async () => {
  try {
    await createDatabase();

    console.log('');
    console.log('开始连接数据库...');
    await testConnection();

    console.log('开始同步数据库表结构...');
    await sequelize.sync({
      alter: process.env.NODE_ENV === 'development',
      force: false,
    });

    console.log('✅ 数据库表同步完成！');

    console.log('\n=== 数据库表结构 ===');
    console.log('1. users - 用户表');
    console.log('   - id: 主键');
    console.log('   - username: 用户名（唯一）');
    console.log('   - email: 邮箱（唯一）');
    console.log('   - password: 密码（bcrypt加密）');
    console.log('   - avatar: 头像URL');
    console.log('   - status: 状态（1-正常，0-禁用）');
    console.log('   - created_at, updated_at, deleted_at');
    console.log('');
    console.log('2. conversations - 会话表');
    console.log('   - id: 主键');
    console.log('   - user_id: 用户ID（外键）');
    console.log('   - title: 会话标题');
    console.log('   - status: 状态（1-正常，0-删除）');
    console.log('   - created_at, updated_at, deleted_at');
    console.log('');
    console.log('3. messages - 消息表');
    console.log('   - id: 主键');
    console.log('   - user_id: 用户ID（外键）');
    console.log('   - conversation_id: 会话ID（外键）');
    console.log('   - role: 角色（user/assistant/system）');
    console.log('   - content: 消息内容');
    console.log('   - status: 状态（sending/success/failed）');
    console.log('   - error_message: 错误信息');
    console.log('   - tokens: 消耗的token数');
    console.log('   - created_at, updated_at');
    console.log('');
    console.log('=== 关联关系 ===');
    console.log('User -> Conversation: 一对多');
    console.log('Conversation -> Message: 一对多');
    console.log('User -> Message: 一对多');

    process.exit(0);
  } catch (error) {
    console.error('数据库初始化失败:', error);
    process.exit(1);
  }
};

initDatabase();
