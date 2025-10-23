/**
 * File: src/monitoring/logs.store.js
 * Description: In-memory ring buffer for monitoring logs (HTTP requests, alerts).
 * Dependencies: eventBus (for alerts), used by metrics middleware.
 * Usage: pushHttpLog({...}); pushAlertLog({...}); queryLogs(filters);
 */
const eventBus = require('../utils/eventBus');

const CAPACITY = Number(process.env.MONITOR_LOG_CAPACITY || 100000);
const logs = new Array(CAPACITY);
let head = 0; // next write position
let size = 0; // current number of items

function push(item) {
  logs[head] = item;
  head = (head + 1) % CAPACITY;
  size = Math.min(size + 1, CAPACITY);
}

function pushHttpLog({ ts, method, route, url, status, durationMs }) {
  const severity = Number(status) >= 500 ? 'error' : 'info';
  const entry = { ts, type: 'http.request', severity, method, route, url, status, durationMs };
  push(entry);
  // Emit socket-friendly event via the app-wide bus
  try {
    eventBus.emit('monitor.log', entry);
  } catch (_) {}
}

function pushAlertLog({ ts, type, payload }) {
  const entry = { ts, type, severity: 'warn', payload };
  push(entry);
  try {
    eventBus.emit('monitor.alert', entry);
  } catch (_) {}
}

function getAll() {
  // Return in chronological order
  const out = [];
  for (let i = 0; i < size; i++) {
    const idx = (head - size + i + CAPACITY) % CAPACITY;
    const item = logs[idx];
    if (item) out.push(item);
  }
  return out;
}

function queryLogs({ start, end, severity, search, minLatencyMs, minErrorRatePct }) {
  const startTs = start ? Number(start) : 0;
  const endTs = end ? Number(end) : Number.MAX_SAFE_INTEGER;
  const severities = Array.isArray(severity) ? new Set(severity) : severity ? new Set([severity]) : null;
  const term = (search || '').toLowerCase();
  const hasTerm = term.length > 0;
  const minLat = minLatencyMs ? Number(minLatencyMs) : null;
  // minErrorRatePct applies only to timeseries; here we ignore per-log

  return getAll().filter((l) => {
    if (l.ts < startTs || l.ts > endTs) return false;
    if (severities && !severities.has(l.severity)) return false;
    if (minLat != null && Number(l.durationMs || 0) < minLat) return false;
    if (hasTerm) {
      const blob = JSON.stringify(l).toLowerCase();
      if (!blob.includes(term)) return false;
    }
    return true;
  });
}

// Subscribe to alert events
eventBus.on('alert.triggered', (evt) => {
  pushAlertLog({ ts: evt.ts || Date.now(), type: evt.type, payload: evt.payload });
});

module.exports = { pushHttpLog, pushAlertLog, queryLogs, getAll };