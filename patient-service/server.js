// ---------------------------------------------------------------------------
// Patient Service
// Responsibility: manage patient registration and lookup -- nothing else.
// Owns its own database (patient_db). Called synchronously (REST) by the
// Appointment Service to confirm a patient exists before booking.
// ---------------------------------------------------------------------------

const express = require("express");
const { pool, initDb } = require("./db");

const app = express();
app.use(express.json()); // parse JSON request bodies

const PORT = process.env.PORT || 3001;

// --- Health endpoint -------------------------------------------------------
// Used by Docker Compose healthchecks AND Kubernetes liveness/readiness probes
// to decide whether this service is alive and ready for traffic.
app.get("/health", (req, res) => {
  res.json({ status: "UP", service: "patient-service" });
});

// --- Read all patients -----------------------------------------------------
app.get("/patients", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM patients ORDER BY id");
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Read one patient by id ------------------------------------------------
// Returns 404 if the patient doesn't exist -- the Appointment Service relies
// on this to reject bookings for unknown patients.
app.get("/patients/:id", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM patients WHERE id = $1", [
      req.params.id,
    ]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Patient not found" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Create a patient ------------------------------------------------------
app.post("/patients", async (req, res) => {
  try {
    const { name, age, gender, phone } = req.body;
    const result = await pool.query(
      "INSERT INTO patients (name, age, gender, phone) VALUES ($1, $2, $3, $4) RETURNING *",
      [name, age, gender, phone]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Initialise the database first, then start accepting requests.
initDb()
  .then(() => {
    app.listen(PORT, () =>
      console.log(`Patient Service running on port ${PORT}`)
    );
  })
  .catch((err) => {
    console.error("Failed to start Patient Service:", err.message);
    process.exit(1);
  });
