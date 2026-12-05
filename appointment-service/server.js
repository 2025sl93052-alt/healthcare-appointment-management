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
const rateLimit = require("express-rate-limit");
const { pool, initDb } = require("./db");
const breaker = require("./breaker");
const { connectQueue, publishAppointmentBooked, isQueueConnected } = require("./queue");

const app = express();
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization')
  if (req.method === 'OPTIONS') return res.sendStatus(204)
  next()
})
app.use(express.json());

// Rate limiter: booking — 30 per 15 min per IP to prevent spam
const bookingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later" },
});

const PORT = process.env.PORT || 3002;
const PATIENT_URL =
  process.env.PATIENT_SERVICE_URL || "http://localhost:3001";

// --- Health endpoint -------------------------------------------------------
app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    const queueUp = isQueueConnected();
    if (!queueUp) {
      return res.status(503).json({ status: "DOWN", service: "appointment-service", reason: "RabbitMQ disconnected" });
    }
    res.json({ status: "UP", service: "appointment-service" });
  } catch {
    res.status(503).json({ status: "DOWN", service: "appointment-service" });
  }
});

// --- Book an appointment ---------------------------------------------------
app.post("/appointments", bookingLimiter, async (req, res) => {
  const { patient_id, doctor, doctor_id, appointment_date, amount, slot_id, slot_start, slot_end, reason } = req.body;

  if (!patient_id || !doctor || !appointment_date)
    return res.status(400).json({ message: "patient_id, doctor and appointment_date are required" });

  if (isNaN(Date.parse(appointment_date)))
    return res.status(400).json({ message: "appointment_date must be a valid date (YYYY-MM-DD)" });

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
      .json({ message: "Cannot book: patient not found or patient service unavailable", detail: err.message });
  }

  try {
    // 2. Save the appointment first (we need its id for the invoice).
    const insert = await pool.query(
      "INSERT INTO appointments (patient_id, doctor, doctor_id, appointment_date, slot_id, slot_start, slot_end, reason, status) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'BOOKED') RETURNING *",
      [patient_id, doctor, doctor_id || null, appointment_date, slot_id || null, slot_start || null, slot_end || null, reason || null]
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
      patient_id: patient.patient_id || null,
      patient_name: patient.name,
      doctor,
      doctor_id: doctor_id || null,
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
    const { patient_id, doctor_id } = req.query
    let result
    if (patient_id) {
      result = await pool.query("SELECT * FROM appointments WHERE patient_id = $1 ORDER BY appointment_date DESC", [patient_id])
    } else if (doctor_id) {
      result = await pool.query("SELECT * FROM appointments WHERE doctor_id = $1 ORDER BY appointment_date DESC", [doctor_id])
    } else {
      result = await pool.query("SELECT * FROM appointments ORDER BY id DESC")
    }
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Get booked slot_ids for a doctor on a date ---------------------------
app.get("/appointments/booked-slots", async (req, res) => {
  try {
    const { doctor_id, date } = req.query
    if (!doctor_id || !date) return res.status(400).json({ message: "doctor_id and date required" })
    const result = await pool.query(
      "SELECT slot_id, slot_start, slot_end FROM appointments WHERE doctor_id = $1 AND appointment_date = $2 AND status != 'CANCELLED'",
      [doctor_id, date]
    )
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// --- Reschedule appointment -----------------------------------------------
app.put("/appointments/:id", async (req, res) => {
  try {
    const { appointment_date, slot_id, slot_start, slot_end } = req.body
    if (!appointment_date)
      return res.status(400).json({ message: "appointment_date is required" })
    const result = await pool.query(
      "UPDATE appointments SET appointment_date = $1, slot_id = $2, slot_start = $3, slot_end = $4, status = 'BOOKED' WHERE id = $5 AND status != 'CANCELLED' RETURNING *",
      [appointment_date, slot_id || null, slot_start || null, slot_end || null, req.params.id]
    )
    if (result.rows.length === 0)
      return res.status(404).json({ message: "Appointment not found or already cancelled" })
    res.json({ message: "Appointment rescheduled", appointment: result.rows[0] })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// --- Cancel appointment ---------------------------------------------------
app.delete("/appointments/:id", async (req, res) => {
  try {
    const result = await pool.query(
      "UPDATE appointments SET status = 'CANCELLED' WHERE id = $1 AND status != 'CANCELLED' RETURNING *",
      [req.params.id]
    )
    if (result.rows.length === 0)
      return res.status(404).json({ message: "Appointment not found or already cancelled" })
    res.json({ message: "Appointment cancelled", appointment: result.rows[0] })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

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
