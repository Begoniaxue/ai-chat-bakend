const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Message = sequelize.define(
  'Message',
  {
    id: {
      type: DataTypes.BIGINT.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    user_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
      comment: '用户ID',
    },
    conversation_id: {
      type: DataTypes.BIGINT.UNSIGNED,
      allowNull: false,
      comment: '会话ID',
    },
    role: {
      type: DataTypes.ENUM('user', 'assistant', 'system'),
      allowNull: false,
      comment: '角色：user-用户，assistant-AI，system-系统',
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
      comment: '消息内容',
    },
    status: {
      type: DataTypes.ENUM('sending', 'success', 'failed'),
      defaultValue: 'success',
      comment: '状态：sending-发送中，success-成功，failed-失败',
    },
    error_message: {
      type: DataTypes.STRING(500),
      allowNull: true,
      comment: '错误信息',
    },
    tokens: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: '消耗的token数',
    },
  },
  {
    tableName: 'messages',
    timestamps: true,
    indexes: [
      {
        fields: ['conversation_id'],
      },
      {
        fields: ['user_id'],
      },
      {
        fields: ['createdAt'],
      },
    ],
  }
);

module.exports = Message;
