// ---------------------------------------------------------------------------
// Billing Service
// Responsibility: generate an invoice for a booked appointment.
// Owns its own database (billing_db). Called synchronously by the Appointment
// Service THROUGH A CIRCUIT BREAKER -- when this service is down, the breaker
// trips and the Appointment Service falls back to "invoice pending".
// ---------------------------------------------------------------------------

const express = require("express");
const { pool, initDb } = require("./db");

const app = express();
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization')
  if (req.method === 'OPTIONS') return res.sendStatus(204)
  next()
})
app.use(express.json());

const PORT = process.env.PORT || 3003;

// --- Health endpoint -------------------------------------------------------
app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "UP", service: "billing-service" });
  } catch {
    res.status(503).json({ status: "DOWN", service: "billing-service" });
  }
});

// --- Create an invoice for an appointment ----------------------------------
app.post("/invoices", async (req, res) => {
  try {
    const { appointment_id, amount } = req.body;
    if (!appointment_id || amount == null)
      return res.status(400).json({ message: "appointment_id and amount are required" });
    if (typeof amount !== "number" || amount <= 0)
      return res.status(400).json({ message: "amount must be a positive number" });
    const result = await pool.query(
      "INSERT INTO invoices (appointment_id, amount, status) VALUES ($1, $2, 'GENERATED') RETURNING *",
      [appointment_id, amount]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- List all invoices (admin view) ----------------------------------------
app.get("/invoices", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM invoices ORDER BY id DESC");
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Read one invoice ------------------------------------------------------
app.get("/invoices/:id", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM invoices WHERE id = $1", [
      req.params.id,
    ]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Invoice not found" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

initDb()
  .then(() => {
    app.listen(PORT, () =>
      console.log(`Billing Service running on port ${PORT}`)
    );
  })
  .catch((err) => {
    console.error("Failed to start Billing Service:", err.message);
    process.exit(1);
  });
