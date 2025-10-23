const eventBus = require('../utils/eventBus');
const logger = require('../utils/logger');

eventBus.on('user.created', (user) => {
  logger.info('User created: %s <%s>', user.name, user.email);
});