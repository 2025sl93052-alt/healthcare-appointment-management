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
app.use(express.json());

const PORT = process.env.PORT || 3003;

// --- Health endpoint -------------------------------------------------------
app.get("/health", (req, res) => {
  res.json({ status: "UP", service: "billing-service" });
});

// --- Create an invoice for an appointment ----------------------------------
app.post("/invoices", async (req, res) => {
  try {
    const { appointment_id, amount } = req.body;
    const result = await pool.query(
      "INSERT INTO invoices (appointment_id, amount, status) VALUES ($1, $2, 'GENERATED') RETURNING *",
      [appointment_id, amount]
    );
    res.status(201).json(result.rows[0]);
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
