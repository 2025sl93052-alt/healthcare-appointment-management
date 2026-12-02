// ---------------------------------------------------------------------------
// CIRCUIT BREAKER (opossum) wrapping the call to the Billing Service.
//
// Why: Billing is a dependency that can go down or get slow. Without
// protection, every booking would hang waiting for Billing and could cascade
// into failing the whole Appointment Service. The circuit breaker watches the
// Billing calls and, once too many fail, "opens" -- it stops calling Billing
// and instantly returns a fallback ("invoice pending"). After a cool-down it
// tests recovery ("half-open") and closes again when Billing is healthy.
//
// This is the component demonstrated in Failure Demo (a).
// ---------------------------------------------------------------------------

const CircuitBreaker = require("opossum");
const axios = require("axios");

const BILLING_URL = process.env.BILLING_SERVICE_URL || "http://localhost:3003";

// The actual (protected) action: ask Billing to create an invoice.
async function callBilling(appointmentId, amount) {
  const response = await axios.post(`${BILLING_URL}/invoices`, {
    appointment_id: appointmentId,
    amount,
  });
  return response.data; // { id, appointment_id, amount, status: 'GENERATED', ... }
}

// Breaker configuration -- these are the numbers you state in the report.
const options = {
  timeout: parseInt(process.env.CB_TIMEOUT_MS || "3000", 10), // call must finish within 3s
  errorThresholdPercentage: parseInt(process.env.CB_ERROR_THRESHOLD || "50", 10), // open at 50% failures
  resetTimeout: parseInt(process.env.CB_RESET_TIMEOUT_MS || "10000", 10), // after 10s, try again (half-open)
  // Minimum number of requests in the rolling window before the breaker is
  // allowed to open. Kept low (3) so the failure demo trips quickly and
  // visibly instead of needing ~10 requests first.
  volumeThreshold: parseInt(process.env.CB_VOLUME_THRESHOLD || "3", 10),
};

const breaker = new CircuitBreaker(callBilling, options);

// Fallback: what we return INSTEAD of a real invoice when Billing is down
// or the breaker is open. The appointment is still saved -- we just mark the
// invoice as pending and generate it later.
breaker.fallback(() => ({
  status: "PENDING",
  message: "Invoice pending - billing service unavailable",
}));

// Log state transitions -- these console lines are what you screenshot for the
// circuit-breaker demo.
breaker.on("open", () =>
  console.log("[CIRCUIT BREAKER] OPEN -> billing is failing; serving fallback")
);
breaker.on("halfOpen", () =>
  console.log("[CIRCUIT BREAKER] HALF-OPEN -> testing if billing has recovered")
);
breaker.on("close", () =>
  console.log("[CIRCUIT BREAKER] CLOSED -> billing healthy again")
);
breaker.on("fallback", () =>
  console.log("[CIRCUIT BREAKER] FALLBACK -> returned 'invoice pending'")
);

module.exports = breaker;
