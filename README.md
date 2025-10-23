# EaseIt Express Boilerplate

A clean, production-friendly Express boilerplate focused on maintainability, security, monitoring, and documentation. It follows a layered architecture (routes → controllers → services → models) with EJS views, Swagger-powered API docs, Prometheus-style metrics, and a lightweight, dependency-free MicroChart for dashboards.

## Highlights

- Three-layer architecture with clear separation of concerns
- EJS views with shared layouts and partials
- Secure defaults with Helmet and CSP nonce for inline view scripts
- Monitoring dashboard (requests/second, latency, error rate) using MicroChart (Canvas)
- Prometheus metrics via `prom-client`
- Swagger UI (`/api/v1/docs`) generated from JSDoc with `swagger-jsdoc`
- Logging with `winston` and request logging via `morgan`
- Optional MongoDB integration with `mongoose`

## Folder Structure

```text
my-express-app
├── src                      # Application source
│   ├── app.js               # Express app setup (views, static, vendor, CSP, routes)
│   ├── server.js            # Server initialization (DB connect, monitor ticker)
│   ├── config               # Configuration files (dotenv, env access)
│   │   └── index.js         # Loads .env (override), exports env config
│   ├── controllers          # Business logic (handles requests/responses)
│   │   ├── user.controller.js        # Users controller (validates, delegates, responds)
│   │   └── validators                 # Request validation rules (express-validator)
│   │       └── user.validator.js     # User payload validation rules
│   ├── database             # Database connectors
│   │   └── mongoose.js      # MongoDB connector (optional)
│   ├── docs                 # Swagger/OpenAPI docs generation
│   │   └── swagger.js       # swagger-jsdoc config & build
│   ├── middlewares          # Custom middleware (logging, metrics, errors, 404)
│   │   ├── errorHandler.js  # Central error handler
│   │   ├── logger.js        # morgan → winston bridge
│   │   ├── metrics.js       # Records Prometheus metrics + logs store
│   │   └── notFound.js      # 404 handler
│   ├── models               # Database models & schemas
│   │   └── user.model.js    # Example user model (optional)
│   ├── monitoring           # Monitoring snapshots, metrics, alerts
│   │   ├── alerts.js        # Basic alert hooks (example)
│   │   ├── logs.store.js    # In-memory log ring buffer and query helpers
│   │   ├── metrics.js       # Prometheus metrics and computed snapshot
│   │   └── timeseries.store.js # In-memory timeseries + ticker
│   ├── public               # Static assets served under /static
│   │   ├── css              # Global styles
│   │   │   └── style.css
│   │   └── js               # Frontend scripts
│   │       └── microchart.js # Lightweight Canvas line chart (UMD)
│   ├── routes               # API route definitions
│   │   ├── docs.routes.js   # Mounts Swagger UI at /api/v1/docs
│   │   ├── index.js         # API router (/api/v1)
│   │   ├── monitor.routes.js # Metrics, logs, timeseries, dashboard
│   │   ├── user.routes.js   # Users API
│   │   └── web.routes.js    # Landing/Docs pages
│   ├── services             # Business logic or external API interactions
│   │   └── user.service.js  # User CRUD orchestration
│   ├── subscribers          # Domain event listeners
│   │   └── user.subscriber.js
│   ├── utils                # Helper functions and utilities
│   │   ├── ApiError.js      # Custom error class
│   │   ├── catchAsync.js    # Async controller wrapper
│   │   ├── eventBus.js      # Simple pub/sub bus
│   │   ├── logger.js        # Winston logger
│   │   └── requestFileLogger.js # Durable request logs (NDJSON + rotation)
│   └── views                # EJS views with shared layout
│       ├── docs.ejs         # Documentation page
│       ├── index.ejs        # Landing page
│       ├── knowledge.ejs    # Knowledge base
│       ├── layouts          # Layouts (main.ejs)
│       ├── monitor          # Monitoring dashboard (React UMD + MicroChart)
│       ├── partials         # Nav/Footer partials
│       └── readme.ejs       # README viewer for convenience
├── .env                     # Environment variables
├── .gitignore               # Files to ignore in version control
├── jest.config.js           # Jest configuration (optional)
├── package.json             # Dependencies and scripts
├── package-lock.json        # Lockfile
└── README.md                # Project documentation (this file)
```

## Getting Started

- Requirements: Node.js 18+; MongoDB optional
- Install: `npm install`
- Configure: create `.env` (or use `samples/.env.sample`)

```ini
PORT=4000
NODE_ENV=development
LOG_LEVEL=info
MONGO_URI=mongodb://localhost:27017/easeit_chat
```

- Run (development): `npm run dev`
- Run (production): `npm start`

## Security & CSP

- Helmet sets secure defaults.
- A per-request CSP nonce is injected; inline scripts in views include `nonce="<%= nonce %>"` and are allowed by the CSP header.

## Static & Vendor Assets

- Static files under `src/public` are served at `/static`.
- UMD vendor bundles are served at:
  - `/vendor/react` and `/vendor/react-dom` from `node_modules`
  - Optional: `/vendor/echarts` if you want ECharts UMD (not required for MicroChart)

## Monitoring & Dashboard

- Endpoints: `/api/v1/monitor/metrics`, `/metrics.json`, `/logs`, `/timeseries`.
- Dashboard: `/api/v1/monitor/dashboard` renders charts using `MicroChart` with responsive resizing and theme support.

## API Docs

- Swagger UI is available at `/api/v1/docs`.
- OpenAPI spec is generated from JSDoc in `src/routes/**` via `swagger-jsdoc`.

## Logging

- `winston` structured logs.
- `morgan` HTTP logs forwarded to `winston`.
- Durable request logs persisted as NDJSON in `logs/` with rotation and queries (`requestFileLogger.js`).

## Testing

- Jest + Supertest are included as dev dependencies.
- Sample test files have been removed to keep the boilerplate lean. To add tests, create files under `tests/` and run `npm test`.

## Notes on Cleanup

- Temporary test/traffic generators have been removed.
- If you need synthetic traffic in development, create your own script in `scripts/` and run it manually.

## Scripts

- `npm run dev` → start with nodemon
- `npm start` → start without watch
- `npm test` → run tests (add your own under `tests/`)

## License

- ISC (replace as needed)
