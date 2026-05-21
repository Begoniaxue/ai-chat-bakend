const express = require('express');
const {
  createConversation,
  getConversations,
  updateConversation,
  deleteConversation,
  getConversationMessages,
} = require('../controllers/conversationController');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.post('/', createConversation);
router.get('/', getConversations);
router.put('/:id', updateConversation);
router.delete('/:id', deleteConversation);
router.get('/:id/messages', getConversationMessages);

module.exports = router;
