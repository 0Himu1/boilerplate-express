const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const crypto = require('crypto');
const expressLayouts = require('express-ejs-layouts');
const routes = require('./routes');
const morganMiddleware = require('./middlewares/logger');
const metricsMiddleware = require('./middlewares/metrics');
const notFound = require('./middlewares/notFound');
const errorHandler = require('./middlewares/errorHandler');

// Register subscribers
require('./subscribers/user.subscriber');

const app = express();

// View engine
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');
app.use(expressLayouts);
app.set('layout', 'layouts/main');

// Static assets
// Serve uploads from project root under /static/uploads BEFORE general /static mapping
app.use('/static/uploads', express.static(path.join(__dirname, '..', 'uploads')));
app.use('/static', express.static(path.join(__dirname, 'public')));
// Vendor assets (Chart.js)
app.use(
	'/vendor/chartjs',
	express.static(path.join(__dirname, '..', 'node_modules', 'chart.js', 'dist'))
);
// Vendor assets (React UMD)
app.use(
	'/vendor/react',
	express.static(path.join(__dirname, '..', 'node_modules', 'react', 'umd'))
);
app.use(
	'/vendor/react-dom',
	express.static(path.join(__dirname, '..', 'node_modules', 'react-dom', 'umd'))
);
// Vendor assets (ECharts UMD)
app.use(
	'/vendor/echarts',
	express.static(path.join(__dirname, '..', 'node_modules', 'echarts', 'dist'))
);

// Generate per-request CSP nonce
app.use((req, res, next) => {
	res.locals.nonce = crypto.randomBytes(16).toString('base64');
	next();
});

// Apply Helmet then override CSP to allow our nonce inline script
app.use(helmet());

// Override CSP header with nonce for inline dashboard script
app.use((req, res, next) => {
	const nonce = res.locals.nonce;
	res.setHeader(
		'Content-Security-Policy',
		`default-src 'self'; script-src 'self' 'nonce-${nonce}'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'`
	);
	next();
});

app.use(cors());
app.use(express.json());
app.use(morganMiddleware);
app.use(metricsMiddleware);

// Health check
app.get('/health', (req, res) => {
	res.json({ status: 'ok' });
});

// Web routes
const webRoutes = require('./routes/web.routes');
app.use('/', webRoutes);

// API v1 routes
app.use('/api/v1', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;