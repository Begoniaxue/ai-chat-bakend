const express = require('express');
const { sendMessage } = require('../controllers/messageController');
const authMiddleware = require('../middleware/auth');
const { messageLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.use(authMiddleware);
router.post('/', messageLimiter, sendMessage);

module.exports = router;
