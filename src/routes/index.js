const express = require('express');
const authRoutes = require('./authRoutes');
const conversationRoutes = require('./conversationRoutes');
const messageRoutes = require('./messageRoutes');
const { apiLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'AI Chat Backend is running',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/conversations', apiLimiter, conversationRoutes);
router.use('/messages', apiLimiter, messageRoutes);

module.exports = router;
