const express = require('express');
const { metricsText, snapshot } = require('../monitoring/metrics');
const { queryFileLogs } = require('../utils/requestFileLogger');
const { querySeries } = require('../monitoring/timeseries.store');

const router = express.Router();

router.get('/metrics', async (req, res) => {
  try {
    const txt = await metricsText();
    res.set('Content-Type', 'text/plain');
    res.send(txt);
  } catch (err) {
    res.status(500).send('Metrics error');
  }
});

router.get('/metrics.json', (req, res) => {
  res.json(snapshot());
});

router.get('/logs', async (req, res) => {
  const { start, end, search, page = 1, limit = 200, sort = 'desc', status, method, route } = req.query;
  try {
    const result = await queryFileLogs({ start, end, status, method, route, search, page, limit, sort });
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'Logs query failed' });
  }
});

router.get('/logs/export.csv', async (req, res) => {
  const { start, end, search, sort = 'desc', status, method, route } = req.query;
  try {
    const result = await queryFileLogs({ start, end, status, method, route, search, page: 1, limit: Number.MAX_SAFE_INTEGER, sort });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="monitor-logs.csv"');
    res.write('timestamp,method,route,status,duration_ms\n');
    for (const r of result.items) {
      const ts = new Date(r.ts).toISOString();
      const line = [ts, r.method || '', r.route || '', r.status || '', Number(r.durationMs || 0)].join(',');
      res.write(line + '\n');
    }
    res.end();
  } catch (err) {
    res.status(500).send('Logs export failed');
  }
});

router.get('/timeseries', (req, res) => {
  const { start, end, minErrorRatePct, minLatencyMs, minReqRate } = req.query;
  const items = querySeries({ start, end, minErrorRatePct, minLatencyMs, minReqRate });
  res.json({ items });
});

router.get('/timeseries/export.csv', (req, res) => {
  const { start, end, minErrorRatePct, minLatencyMs, minReqRate } = req.query;
  const items = querySeries({ start, end, minErrorRatePct, minLatencyMs, minReqRate });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="monitor-timeseries.csv"');
  res.write('timestamp,total_requests,error_rate_pct,avg_latency_ms,req_rate_per_sec\n');
  for (const p of items) {
    const ts = new Date(p.ts).toISOString();
    const line = [
      ts,
      Number(p.totalRequests || 0),
      Number(p.errorRatePct || 0).toFixed(4),
      Number(p.avgLatencyMs || 0).toFixed(2),
      Number(p.reqRatePerSec || 0).toFixed(4)
    ].join(',');
    res.write(line + '\n');
  }
  res.end();
});

router.get('/dashboard', async (req, res) => {
  try {
    res.render('monitor/dashboard', {
      title: 'Monitoring Dashboard',
      monitorFullWidth: true,
      nonce: res.locals.nonce,
    });
  } catch (err) {
    req.logger?.error('monitor.dashboard.render.error', { err });
    res.status(500).send('Dashboard render error');
  }
});

module.exports = router;