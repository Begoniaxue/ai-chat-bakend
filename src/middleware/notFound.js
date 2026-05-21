const { NotFoundError } = require('../utils/errors');

const notFoundHandler = (req, res, next) => {
  next(new NotFoundError(`找不到 ${req.method} ${req.originalUrl}`));
};

module.exports = notFoundHandler;
