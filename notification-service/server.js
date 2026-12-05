// ---------------------------------------------------------------------------
// Notification Service
// Responsibility: send appointment confirmations.
// It does NOT expose a booking API. It consumes AppointmentBooked events from
// RabbitMQ (see consumer.js) and stores a notification record. The /notifications
// endpoint lets you prove the consumer worked.
// ---------------------------------------------------------------------------

const express = require("express");
const helmet  = require("helmet");
const morgan  = require("morgan");
const jwt = require("jsonwebtoken");
const { pool, initDb } = require("./db");
const { startConsumer, isConsumerReady } = require("./consumer");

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
const PORT = process.env.PORT || 3004;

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
    if (!isConsumerReady()) {
      return res.status(503).json({ status: "DOWN", service: "notification-service", reason: "RabbitMQ disconnected" });
    }
    res.json({ status: "UP", service: "notification-service" });
  } catch {
    res.status(503).json({ status: "DOWN", service: "notification-service" });
  }
});

app.get("/metrics", (req, res) => {
  res.json({
    service: "notification-service",
    uptime_seconds: Math.floor((Date.now() - _startTime) / 1000),
    total_requests: _reqCount,
    total_errors:   _errCount,
  });
});

// --- List notifications ----------------------------------------------------
// - admin: all notifications
// - doctor: only notifications where doctor_id matches their user id
// - patient: only notifications matching their patient_id
app.get("/notifications", authenticate, async (req, res) => {
  try {
    let result
    if (req.user?.role === 'admin') {
      result = await pool.query("SELECT * FROM notifications ORDER BY id DESC")
    } else if (req.user?.role === 'doctor') {
      result = await pool.query(
        "SELECT * FROM notifications WHERE doctor_id = $1 ORDER BY id DESC",
        [req.user.id]
      )
    } else if (req.user?.role === 'patient') {
      result = await pool.query(
        "SELECT * FROM notifications WHERE patient_id = $1 ORDER BY id DESC",
        [req.user.patient_id]
      )
    } else {
      return res.status(403).json({ message: "Access denied" });
    }
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Start up: init DB, start the queue consumer, then listen for HTTP.
initDb()
  .then(() => {
    startConsumer();
    app.listen(PORT, () =>
      console.log(`Notification Service running on port ${PORT}`)
    );
  })
  .catch((err) => {
    console.error("Failed to start Notification Service:", err.message);
    process.exit(1);
  });
