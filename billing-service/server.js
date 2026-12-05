// ---------------------------------------------------------------------------
// Billing Service
// Responsibility: generate an invoice for a booked appointment.
// Owns its own database (billing_db). Called synchronously by the Appointment
// Service THROUGH A CIRCUIT BREAKER -- when this service is down, the breaker
// trips and the Appointment Service falls back to "invoice pending".
// ---------------------------------------------------------------------------

const express = require("express");
const helmet  = require("helmet");
const morgan  = require("morgan");
const jwt = require("jsonwebtoken");
const { pool, initDb } = require("./db");

const app = express();
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization')
  if (req.method === 'OPTIONS') return res.sendStatus(204)
  next()
})
app.use(morgan("combined"));
app.use(express.json());
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' }, contentSecurityPolicy: false }));

// Metrics counters (in-memory, reset on restart)
let _reqCount = 0, _errCount = 0;
const _startTime = Date.now();
app.use((req, res, next) => {
  if (req.path !== '/metrics') _reqCount++;
  res.on('finish', () => { if (req.path !== '/metrics' && res.statusCode >= 400) _errCount++; });
  next();
});
const JWT_SECRET = process.env.JWT_SECRET || "clinic_secret_key";
const PORT = process.env.PORT || 3003;

// --- Auth middleware -------------------------------------------------------
// POST /invoices is intentionally left unprotected: it is called
// service-to-service by the Appointment Service (which has no user token).
// All read endpoints require a valid JWT so patients and admins can retrieve
// their own invoice data.
function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ message: "No token provided" });
  const token = header.split(" ")[1];
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
}

// --- Health & Metrics -------------------------------------------------------
app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "UP", service: "billing-service" });
  } catch {
    res.status(503).json({ status: "DOWN", service: "billing-service" });
  }
});

app.get("/metrics", (req, res) => {
  res.json({
    service: "billing-service",
    uptime_seconds: Math.floor((Date.now() - _startTime) / 1000),
    total_requests: _reqCount,
    total_errors:   _errCount,
  });
});

// --- Create an invoice for an appointment ----------------------------------
// Called internally by the Appointment Service — no JWT required.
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

// --- Look up an invoice by appointment ID ----------------------------------
// This is the primary way clients retrieve an invoice: they know the
// appointment ID, not the internal invoice ID.
app.get("/invoices/by-appointment/:appointment_id", authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM invoices WHERE appointment_id = $1 ORDER BY id DESC LIMIT 1",
      [req.params.appointment_id]
    );
    if (result.rows.length === 0)
      return res.status(404).json({ message: "Invoice not found for this appointment" });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- List all invoices (admin view) ----------------------------------------
app.get("/invoices", authenticate, async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM invoices ORDER BY id DESC");
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Read one invoice by invoice ID ----------------------------------------
app.get("/invoices/:id", authenticate, async (req, res) => {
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
