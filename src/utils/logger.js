const LOG_LEVELS = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const getCurrentLogLevel = () => {
  const level = (process.env.LOG_LEVEL || 'info').toLowerCase();
  return LOG_LEVELS[level] !== undefined ? LOG_LEVELS[level] : LOG_LEVELS.info;
};

const formatMessage = (level, message, data = {}) => {
  const timestamp = new Date().toISOString();
  const logData = {
    timestamp,
    level,
    message,
    ...data,
  };
  return JSON.stringify(logData);
};

const shouldLog = (level) => {
  return LOG_LEVELS[level] >= getCurrentLogLevel();
};

const debug = (message, data = {}) => {
  if (shouldLog('debug')) {
    console.log(formatMessage('DEBUG', message, data));
  }
};

const info = (message, data = {}) => {
  if (shouldLog('info')) {
    console.log(formatMessage('INFO', message, data));
  }
};

const warn = (message, data = {}) => {
  if (shouldLog('warn')) {
    console.warn(formatMessage('WARN', message, data));
  }
};

const error = (message, data = {}) => {
  if (shouldLog('error')) {
    console.error(formatMessage('ERROR', message, data));
  }
};

module.exports = {
  debug,
  info,
  warn,
  error,
};
