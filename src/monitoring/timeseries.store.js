/**
 * File: src/monitoring/timeseries.store.js
 * Description: In-memory store of periodic monitoring snapshots for charts.
 * Dependencies: monitoring/metrics.snapshot(), utils/eventBus
 * Usage: startMonitorTicker(); querySeries({ start, end, thresholds });
 */
const { snapshot } = require('./metrics');
const eventBus = require('../utils/eventBus');

const SERIES_CAPACITY = Number(process.env.MONITOR_SERIES_CAPACITY || 10000);
const series = new Array(SERIES_CAPACITY);
let head = 0;
let size = 0;
let ticker = null;

function pushPoint(point) {
	series[head] = point;
	head = (head + 1) % SERIES_CAPACITY;
	size = Math.min(size + 1, SERIES_CAPACITY);
	try {
		eventBus.emit('monitor.ts', { point });
	} catch (_) {}
}

function getAll() {
	const out = [];
	for (let i = 0; i < size; i++) {
		const idx = (head - size + i + SERIES_CAPACITY) % SERIES_CAPACITY;
		const item = series[idx];
		if (item) out.push(item);
	}
	return out;
}

function sampleOnce() {
	const s = snapshot();
	pushPoint({ ts: Date.now(), ...s });
}

function startMonitorTicker() {
	if (ticker) return;
	const intervalMs = Number(process.env.MONITOR_TICKER_MS || 5000);
	// Seed once immediately
	sampleOnce();
	ticker = setInterval(sampleOnce, intervalMs);
}

function querySeries({
	start,
	end,
	minErrorRatePct,
	minLatencyMs,
	minReqRate,
}) {
	const startTs = start ? Number(start) : 0;
	const endTs = end ? Number(end) : Number.MAX_SAFE_INTEGER;
	const minErr = minErrorRatePct != null ? Number(minErrorRatePct) : null;
	const minLat = minLatencyMs != null ? Number(minLatencyMs) : null;
	const minReq = minReqRate != null ? Number(minReqRate) : null;
	return getAll().filter(p => {
		if (p.ts < startTs || p.ts > endTs) return false;
		if (minErr != null && Number(p.errorRatePct || 0) < minErr) return false;
		if (minLat != null && Number(p.avgLatencyMs || 0) < minLat) return false;
		if (minReq != null && Number(p.reqRatePerSec || 0) < minReq) return false;
		return true;
	});
}

module.exports = { startMonitorTicker, querySeries, getAll };
