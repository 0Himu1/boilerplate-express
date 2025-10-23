const { recordRequest } = require('../monitoring/metrics');
const { pushHttpLog } = require('../monitoring/logs.store');
const { logRequest } = require('../utils/requestFileLogger');

module.exports = (req, res, next) => {
	const start = process.hrtime.bigint();
	res.on('finish', () => {
		const end = process.hrtime.bigint();
		const durationNs = Number(end - start);
		const durationMs = durationNs / 1e6;
		const route =
			req.route && req.route.path ? req.route.path : req.originalUrl;
		const url = req.originalUrl;
		const status = res.statusCode;
		recordRequest({ method: req.method, route, status, durationMs });
		// Also push to log store for table view (in-memory)
		pushHttpLog({
			ts: Date.now(),
			method: req.method,
			route,
			url,
			status,
			durationMs,
		});
		// Persist to disk for durability
		logRequest({
			ts: Date.now(),
			method: req.method,
			route,
			url,
			status,
			durationMs,
		});
	});
	next();
};
