// ---------------------------------------------------------------------------
// CIRCUIT BREAKER (opossum) wrapping the synchronous call to Patient Service.
//
// Why: Patient Service is a hard dependency for every booking — we cannot
// proceed without confirming the patient exists. Without a breaker, a slow
// or unresponsive Patient Service causes booking requests to hang for the
// full axios timeout, exhausting the thread pool and cascading failures.
// The breaker detects repeated failures, opens (fast-fails immediately),
// and closes again once Patient Service recovers.
//
// errorFilter: a 404 (patient not found) is a valid business response, not
// a service failure — we exclude it so a stream of bad patient_ids doesn't
// trip the breaker.
// ---------------------------------------------------------------------------

const CircuitBreaker = require("opossum");
const axios = require("axios");

const PATIENT_URL = process.env.PATIENT_SERVICE_URL || "http://localhost:3001";

async function callPatient(patientId, authHeader) {
  const config = authHeader ? { headers: { Authorization: authHeader } } : {};
  const response = await axios.get(`${PATIENT_URL}/patients/${patientId}`, config);
  return response.data;
}

const options = {
  timeout: parseInt(process.env.CB_TIMEOUT_MS || "3000", 10),
  errorThresholdPercentage: parseInt(process.env.CB_ERROR_THRESHOLD || "50", 10),
  resetTimeout: parseInt(process.env.CB_RESET_TIMEOUT_MS || "10000", 10),
  volumeThreshold: parseInt(process.env.CB_VOLUME_THRESHOLD || "3", 10),
  // Don't count 404 (patient not found) as a service failure
  errorFilter: (err) => err.response && err.response.status === 404,
};

const patientBreaker = new CircuitBreaker(callPatient, options);

patientBreaker.on("open", () =>
  console.log("[CIRCUIT BREAKER] OPEN -> patient-service failing; bookings blocked")
);
patientBreaker.on("halfOpen", () =>
  console.log("[CIRCUIT BREAKER] HALF-OPEN -> testing if patient-service recovered")
);
patientBreaker.on("close", () =>
  console.log("[CIRCUIT BREAKER] CLOSED -> patient-service healthy again")
);
patientBreaker.on("fallback", () =>
  console.log("[CIRCUIT BREAKER] FALLBACK -> patient-service unreachable")
);

module.exports = patientBreaker;
