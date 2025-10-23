const eventBus = require('../utils/eventBus');
const logger = require('../utils/logger');
const config = require('../config');
const { snapshot } = require('./metrics');

const thresholds = {
  errorRatePct: Number(process.env.ALERT_ERROR_RATE_PCT || 5),
  latencyMs: Number(process.env.ALERT_LATENCY_MS || 1000),
  memoryMb: Number(process.env.ALERT_MEMORY_MB || 1024),
};

function checkMemory() {
  const mem = process.memoryUsage();
  const rssMb = mem.rss / (1024 * 1024);
  if (rssMb > thresholds.memoryMb) {
    triggerAlert('memory.threshold.exceeded', { rssMb });
  }
}

function checkSnapshot() {
  const s = snapshot();
  if (s.errorRatePct > thresholds.errorRatePct) {
    triggerAlert('error.rate.high', { errorRatePct: s.errorRatePct });
  }
  if (s.avgLatencyMs > thresholds.latencyMs) {
    triggerAlert('latency.high', { avgLatencyMs: s.avgLatencyMs });
  }
}

function triggerAlert(type, payload) {
  logger.warn(`ALERT: ${type}`, payload);
  eventBus.emit('alert.triggered', { type, payload, ts: Date.now(), env: config.env });
}

function startAlerts() {
  setInterval(() => {
    try {
      checkSnapshot();
      checkMemory();
    } catch (e) {
      logger.error('Alert checking failed: %s', e.message);
    }
  }, 10000);
}

module.exports = { startAlerts, thresholds };