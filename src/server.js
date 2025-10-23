const http = require('http');
const app = require('./app');
const logger = require('./utils/logger');
const config = require('./config');
const db = require('./database/mongoose');
const { startAlerts } = require('./monitoring/alerts');
const { startMonitorTicker } = require('./monitoring/timeseries.store');
const { init: initRequestFileLogger } = require('./utils/requestFileLogger');
const { initSocket } = require('./realtime/socket');

const server = http.createServer(app);

// Attach Socket.IO
initSocket(server);

Promise.resolve(db.connect()).then(() => {
  // Initialize file-based logging and rotation before serving
  initRequestFileLogger();
  server.listen(config.port, () => {
    logger.info(`Server running at http://localhost:${config.port} (${config.env})`);
    startAlerts();
    startMonitorTicker();
  });
});