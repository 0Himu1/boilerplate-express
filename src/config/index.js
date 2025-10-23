const dotenv = require('dotenv');

dotenv.config({ override: true });

const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '4000', 10),
  mongoURI: process.env.MONGO_URI || '',
  logLevel: process.env.LOG_LEVEL || 'info',
};

module.exports = config;