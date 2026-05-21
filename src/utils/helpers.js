const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

const sanitizeInput = (input) => {
  if (typeof input !== 'string') return input;
  return input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+=/gi, '');
};

const truncateText = (text, maxLength = 100) => {
  if (!text || text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

const calculateTokens = (text) => {
  if (!text) return 0;
  return Math.ceil(text.length / 4);
};

const delay = (ms) => {
  return new Promise((resolve) => setTimeout(resolve, ms));
};

module.exports = {
  asyncHandler,
  generateId,
  sanitizeInput,
  truncateText,
  calculateTokens,
  delay,
};
