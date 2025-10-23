const client = require('prom-client');
const logger = require('../utils/logger');

const register = new client.Registry();
client.collectDefaultMetrics({ register, prefix: 'easeit_' });

const httpRequestsTotal = new client.Counter({
	name: 'http_requests_total',
	help: 'Total number of HTTP requests',
	labelNames: ['method', 'route', 'status'],
});

const httpRequestDurationMs = new client.Histogram({
	name: 'http_request_duration_ms',
	help: 'Duration of HTTP requests in ms',
	labelNames: ['method', 'route', 'status'],
	buckets: [50, 100, 200, 300, 500, 750, 1000, 2000, 5000],
});

const httpErrorsTotal = new client.Counter({
	name: 'http_request_errors_total',
	help: 'Total number of error responses (status >= 500)',
	labelNames: ['method', 'route', 'status'],
});

register.registerMetric(httpRequestsTotal);
register.registerMetric(httpRequestDurationMs);
register.registerMetric(httpErrorsTotal);

let lastSnapshot = {
	ts: Date.now(),
	requests: 0,
	errors: 0,
	durationSum: 0,
};

const snapshot = () => {
	const now = Date.now();
	// Aggregate across ALL label sets for histogram count and sum
	const durationMetric = register.getSingleMetric('http_request_duration_ms');
	const durationData =
		durationMetric && typeof durationMetric.get === 'function'
			? durationMetric.get()
			: { values: [] };
	const durationValues = Array.isArray(durationData.values)
		? durationData.values
		: [];
	const durationSum = durationValues
		.filter(v => v.metricName === 'http_request_duration_ms_sum')
		.reduce((acc, v) => acc + (typeof v.value === 'number' ? v.value : 0), 0);
	const requests = durationValues
		.filter(v => v.metricName === 'http_request_duration_ms_count')
		.reduce((acc, v) => acc + (typeof v.value === 'number' ? v.value : 0), 0);

	const errorsMetric = register.getSingleMetric('http_request_errors_total');
	const errorsData =
		errorsMetric && typeof errorsMetric.get === 'function'
			? errorsMetric.get()
			: { values: [] };
	const errorsValues = Array.isArray(errorsData.values)
		? errorsData.values
		: [];
	const errors = errorsValues.reduce(
		(acc, v) => acc + (typeof v.value === 'number' ? v.value : 0),
		0
	);

	const deltaRequests = requests - lastSnapshot.requests;
	const deltaErrors = errors - lastSnapshot.errors;
	const deltaDuration = durationSum - lastSnapshot.durationSum;
	const deltaMs = Math.max(1, now - lastSnapshot.ts);

	const reqRatePerSec = deltaRequests / (deltaMs / 1000);
	const errorRatePct =
		deltaRequests > 0 ? (deltaErrors / deltaRequests) * 100 : 0;
	const avgLatencyMs = deltaRequests > 0 ? deltaDuration / deltaRequests : 0;

	lastSnapshot = { ts: now, requests, errors, durationSum };
	return {
		reqRatePerSec,
		errorRatePct,
		avgLatencyMs,
		totalRequests: requests,
		totalErrors: errors,
	};
};

const recordRequest = ({ method, route, status, durationMs }) => {
	const labels = { method, route, status };
	httpRequestsTotal.inc(labels, 1);
	httpRequestDurationMs.observe(labels, durationMs);
	if (Number(status) >= 500) {
		httpErrorsTotal.inc(labels, 1);
	}
};

const metricsText = async () => register.metrics();

module.exports = { register, recordRequest, metricsText, snapshot };
