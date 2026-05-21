const User = require('./User');
const Conversation = require('./Conversation');
const Message = require('./Message');

User.hasMany(Conversation, {
  foreignKey: 'user_id',
  as: 'conversations',
  onDelete: 'CASCADE',
});

Conversation.belongsTo(User, {
  foreignKey: 'user_id',
  as: 'user',
});

Conversation.hasMany(Message, {
  foreignKey: 'conversation_id',
  as: 'messages',
  onDelete: 'CASCADE',
});

Message.belongsTo(Conversation, {
  foreignKey: 'conversation_id',
  as: 'conversation',
});

Message.belongsTo(User, {
  foreignKey: 'user_id',
  as: 'user',
});

User.hasMany(Message, {
  foreignKey: 'user_id',
  as: 'messages',
  onDelete: 'CASCADE',
});

module.exports = {
  User,
  Conversation,
  Message,
};
