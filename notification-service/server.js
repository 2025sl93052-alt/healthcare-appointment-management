// ---------------------------------------------------------------------------
// Notification Service
// Responsibility: send appointment confirmations.
// It does NOT expose a booking API. It consumes AppointmentBooked events from
// RabbitMQ (see consumer.js) and stores a notification record. The /notifications
// endpoint lets you prove the consumer worked.
// ---------------------------------------------------------------------------

const express = require("express");
const { pool, initDb } = require("./db");
const { startConsumer } = require("./consumer");

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3004;

// --- Health endpoint -------------------------------------------------------
app.get("/health", (req, res) => {
  res.json({ status: "UP", service: "notification-service" });
});

// --- List notifications (proof the queue consumer worked) ------------------
app.get("/notifications", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM notifications ORDER BY id DESC"
    );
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
