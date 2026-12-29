const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const app = require("../server");

let server;
let baseUrl;

before(async () => {
    server = app.listen(0);

    await new Promise((resolve) => {
        server.once("listening", resolve);
    });

    const address = server.address();
    baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
    await new Promise((resolve, reject) => {
        server.close((error) => {
            if (error) reject(error);
            else resolve();
        });
    });
});

test("GET / should return service status", async () => {
    const response = await fetch(`${baseUrl}/`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.service, "order-service");
    assert.equal(body.status, "running");
});

test("GET /health/live should return alive", async () => {
    const response = await fetch(`${baseUrl}/health/live`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.status, "alive");
});

test("POST /orders should reject missing customer name", async () => {
    const response = await fetch(`${baseUrl}/orders`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({})
    });

    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error, "customer_name is required");
});

test("GET /orders/invalid should return 400", async () => {
    const response = await fetch(`${baseUrl}/orders/invalid`);
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error, "Invalid order ID");
});

test("GET /metrics should return Prometheus metrics", async () => {
    const response = await fetch(`${baseUrl}/metrics`);
    const body = await response.text();

    assert.equal(response.status, 200);
    assert.match(body, /http_requests_total/);
});