
const express = require("express");
const pino = require("pino");
const pinoHttp = require("pino-http");
const client = require("prom-client");

const pool = require("./src/config/database");
const ordersRouter = require("./src/routes/orders");

const app = express();
const PORT = process.env.PORT || 3000;

// Logger
const logger = pino({
    level: process.env.LOG_LEVEL || "info"
});

// Middleware
app.use(express.json());
app.use(pinoHttp({ logger }));

// Prometheus registry
const register = new client.Registry();

register.setDefaultLabels({
    service: "order-service"
});

// Collect Node.js process metrics
client.collectDefaultMetrics({ register });

// Total HTTP requests
const httpRequests = new client.Counter({
    name: "http_requests_total",
    help: "Total number of HTTP requests",
    labelNames: ["method", "route", "status_code"],
    registers: [register]
});

// HTTP request duration
const httpDuration = new client.Histogram({
    name: "http_request_duration_seconds",
    help: "HTTP request duration in seconds",
    labelNames: ["method", "route"],
    buckets: [0.05, 0.1, 0.25, 0.5, 1, 2, 5],
    registers: [register]
});

// Active requests
const activeRequests = new client.Gauge({
    name: "http_active_requests",
    help: "Number of HTTP requests currently being processed",
    registers: [register]
});

// Request metrics middleware
app.use((req, res, next) => {
    if (req.path === "/metrics") {
        return next();
    }

    activeRequests.inc();

    const start = process.hrtime.bigint();
    let recorded = false;

    function recordRequest() {
        if (recorded) return;
        recorded = true;

        activeRequests.dec();

        const route = req.route?.path
            ? `${req.baseUrl}${req.route.path}`
            : "unmatched";

        const status = res.writableFinished
            ? String(res.statusCode)
            : "aborted";

        httpRequests.inc({
            method: req.method,
            route,
            status_code: status
        });

        const duration =
            Number(process.hrtime.bigint() - start) / 1e9;

        httpDuration.observe(
            { method: req.method, route },
            duration
        );
    }

    res.once("finish", recordRequest);
    res.once("close", recordRequest);

    next();
});

// Application routes
app.get("/", (req, res) => {
    res.json({
        service: "order-service",
        status: "running"
    });
});

app.get("/health/live", (req, res) => {
    res.status(200).json({
        status: "alive"
    });
});

app.get("/health/ready", async (req, res) => {
    try {
        await pool.query("SELECT 1");

        res.status(200).json({
            status: "ready",
            database: "connected"
        });

    } catch (error) {
        req.log.error(
            { err: error },
            "Database readiness check failed"
        );

        res.status(503).json({
            status: "not ready",
            database: "disconnected"
        });
    }
});

app.get("/health/startup", (req, res) => {
    res.status(200).json({
        status: "started"
    });
});

// PostgreSQL-backed order routes
app.use("/orders", ordersRouter);

// Prometheus metrics endpoint
app.get("/metrics", async (req, res) => {
    try {
        res.set("Content-Type", register.contentType);
        res.end(await register.metrics());

    } catch (error) {
        logger.error(
            { err: error },
            "Failed to generate metrics"
        );

        res.status(500).end();
    }
});

// Temporary error simulation endpoint
app.get("/test-error", (req, res) => {
    res.status(500).json({
        error: "Simulated internal server error"
    });
});

// Centralized error handling
app.use((err, req, res, next) => {

    if (res.headersSent) {
        return next(err);
    }

    req.log.error(
        { err },
        "Unhandled application error"
    );

    res.status(500).json({
        error: "Internal server error"
    });
});

// Start server
if (require.main === module) {
    app.listen(PORT, () => {
        logger.info(
            { port: PORT },
            "Order service started"
        );
    });
}

module.exports = app;
