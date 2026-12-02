// ---------------------------------------------------------------------------
// Appointment Service (the orchestrator)
// Responsibility: book an appointment against a valid patient.
//
// The booking flow (POST /appointments) shows ALL THREE communication styles:
//   1. SYNC REST   -> ask Patient Service "does this patient exist?" (must wait)
//   2. CIRCUIT BREAKER REST -> ask Billing Service to make an invoice
//                              (falls back to "pending" if Billing is down)
//   3. ASYNC QUEUE -> publish "AppointmentBooked" for Notification (fire & forget)
// ---------------------------------------------------------------------------

const express = require("express");
const axios = require("axios");
const { pool, initDb } = require("./db");
const breaker = require("./breaker");
const { connectQueue, publishAppointmentBooked } = require("./queue");

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3002;
const PATIENT_URL =
  process.env.PATIENT_SERVICE_URL || "http://localhost:3001";

// --- Health endpoint -------------------------------------------------------
app.get("/health", (req, res) => {
  res.json({ status: "UP", service: "appointment-service" });
});

// --- Book an appointment ---------------------------------------------------
app.post("/appointments", async (req, res) => {
  const { patient_id, doctor, appointment_date, amount } = req.body;

  // 1. SYNCHRONOUS call to Patient Service. We MUST know the patient exists
  //    before booking, so we wait for the answer. If Patient says 404 (or is
  //    unreachable), we cannot proceed -- the booking is invalid.
  let patient;
  try {
    const response = await axios.get(`${PATIENT_URL}/patients/${patient_id}`);
    patient = response.data;
  } catch (err) {
    return res
      .status(404)
      .json({ message: "Cannot book: patient not found or patient service unavailable" });
  }

  try {
    // 2. Save the appointment first (we need its id for the invoice).
    const insert = await pool.query(
      "INSERT INTO appointments (patient_id, doctor, appointment_date, status) VALUES ($1, $2, $3, 'BOOKED') RETURNING *",
      [patient_id, doctor, appointment_date]
    );
    const appointment = insert.rows[0];

    // 3. Call Billing THROUGH THE CIRCUIT BREAKER. breaker.fire(...) either
    //    returns the real invoice, or -- if Billing is down / breaker open --
    //    resolves with the fallback object { status: 'PENDING', ... }.
    const billing = await breaker.fire(appointment.id, amount || 500);

    // If we got the fallback, the invoice wasn't generated -> mark the
    // appointment as pending billing so it can be reconciled later.
    if (billing.status === "PENDING") {
      await pool.query(
        "UPDATE appointments SET status = 'PENDING_BILLING' WHERE id = $1",
        [appointment.id]
      );
      appointment.status = "PENDING_BILLING";
    }

    // 4. ASYNCHRONOUS: publish the event and move on. We do NOT wait for the
    //    Notification Service -- if it's down, the event waits in the queue.
    publishAppointmentBooked({
      appointment_id: appointment.id,
      patient_name: patient.name,
      doctor,
      appointment_date,
    });

    // 5. Respond to the client.
    res.status(201).json({
      message: "Appointment booked successfully",
      appointment,
      billing,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Read all appointments -------------------------------------------------
app.get("/appointments", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM appointments ORDER BY id");
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Read one appointment --------------------------------------------------
app.get("/appointments/:id", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM appointments WHERE id = $1", [
      req.params.id,
    ]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Appointment not found" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Start up: init DB, connect to the queue, then listen.
initDb()
  .then(async () => {
    await connectQueue();
    app.listen(PORT, () =>
      console.log(`Appointment Service running on port ${PORT}`)
    );
  })
  .catch((err) => {
    console.error("Failed to start Appointment Service:", err.message);
    process.exit(1);
  });
