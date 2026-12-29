
const express = require("express");
const router = express.Router();

const pool = require("../config/database");

// POST /orders - Create a new order
router.post("/", async (req, res, next) => {
  try {
    const { customer_name } = req.body;

    // Validate customer name
    if (
      typeof customer_name !== "string" ||
      !customer_name.trim()
    ) {
      return res.status(400).json({
        error: "customer_name is required"
      });
    }

    const result = await pool.query(
      `INSERT INTO orders (customer_name)
       VALUES ($1)
       RETURNING id, customer_name, status, created_at`,
      [customer_name.trim()]
    );

    res.status(201).json({
      message: "Order created successfully",
      order: result.rows[0]
    });

  } catch (error) {
    next(error);
  }
});


// GET /orders - Retrieve all orders
router.get("/", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, customer_name, status, created_at
       FROM orders
       ORDER BY created_at DESC`
    );

    res.status(200).json({
      count: result.rowCount,
      orders: result.rows
    });

  } catch (error) {
    next(error);
  }
});


// GET /orders/:id - Retrieve one order
router.get("/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        error: "Invalid order ID"
      });
    }

    const result = await pool.query(
      `SELECT id, customer_name, status, created_at
       FROM orders
       WHERE id = $1`,
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        error: "Order not found"
      });
    }

    res.status(200).json({
      order: result.rows[0]
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;
