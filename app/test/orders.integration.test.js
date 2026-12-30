const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");

const app = require("../server");
const pool = require("../src/config/database");

let server;
let baseUrl;

const testCustomer = `CI Test ${Date.now()}`;

before(async () => {
    // Ensure the orders table exists
    await pool.query(`
        CREATE TABLE IF NOT EXISTS orders (
            id BIGSERIAL PRIMARY KEY,
            customer_name VARCHAR(150) NOT NULL,
            status VARCHAR(20) NOT NULL DEFAULT 'CREATED',
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            CONSTRAINT valid_order_status
            CHECK (
                status IN (
                    'CREATED',
                    'PROCESSING',
                    'COMPLETED',
                    'CANCELLED'
                )
            )
        );
    `);

    // Start the API on an available port
    server = app.listen(0);

    await new Promise((resolve) => {
        server.once("listening", resolve);
    });

    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    try {
        await pool.query(
            "DELETE FROM orders WHERE customer_name = $1",
            [testCustomer]
        );
    } finally {
        if (server) {
            await new Promise((resolve, reject) => {
                server.close((error) => {
                    if (error) reject(error);
                    else resolve();
                });
            });
        }

        await pool.end();
    }
});

test("POST /orders should create an order in PostgreSQL", async () => {
    const response = await fetch(`${baseUrl}/orders`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            customer_name: testCustomer
        })
    });

    const body = await response.json();

    assert.equal(response.status, 201);
    assert.equal(body.order.customer_name, testCustomer);
    assert.equal(body.order.status, "CREATED");

    // Verify that the record actually exists in PostgreSQL
    const result = await pool.query(
        "SELECT * FROM orders WHERE customer_name = $1",
        [testCustomer]
    );

    assert.equal(result.rowCount, 1);
});

test("GET /orders should return the created order", async () => {
    const result = await pool.query(
        "SELECT id FROM orders WHERE customer_name = $1",
        [testCustomer]
    );

    const orderId = result.rows[0].id;

    const response = await fetch(`${baseUrl}/orders/${orderId}`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.order.customer_name, testCustomer);
});

test("GET /orders should return the order list", async () => {
    const response = await fetch(`${baseUrl}/orders`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.ok(
        body.orders.some(
            (order) => order.customer_name === testCustomer
        )
    );
});

test("POST /orders should reject invalid customer names", async () => {
    const response = await fetch(`${baseUrl}/orders`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            customer_name: "   "
        })
    });

    assert.equal(response.status, 400);
});