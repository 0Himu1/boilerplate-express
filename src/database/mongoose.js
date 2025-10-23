const mongoose = require('mongoose');
const logger = require('../utils/logger');
const config = require('../config');

const connect = async () => {
  if (!config.mongoURI) {
    logger.warn('MONGO_URI not set; skipping MongoDB connection.');
    return;
  }

  try {
    await mongoose.connect(config.mongoURI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    logger.info('MongoDB connected');
  } catch (err) {
    logger.error(`MongoDB connection error: ${err.message}`);
    process.exit(1);
  }
};

module.exports = { connect };