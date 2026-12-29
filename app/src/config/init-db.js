const pool = require("./database");

async function initializeDatabase() {
  try {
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

    console.log("Orders table created successfully");

  } catch (error) {
    console.error("Database initialization failed:", error.message);
    process.exitCode = 1;

  } finally {
    await pool.end();
  }
}

initializeDatabase();