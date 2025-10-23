const logger = require('../utils/logger');

const errorHandler = (err, req, res, next) => {
  const status = err.statusCode || 500;
  const message = err.message || 'Server Error';

  logger.error('Error: %s', err.stack || err.message);
  res.status(status).json({ message });
};

module.exports = errorHandler;