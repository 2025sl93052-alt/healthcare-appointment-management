// ---------------------------------------------------------------------------
// Database setup for the Billing Service (its own database: billing_db).
// Creates the invoices table on startup, with connection retries.
// ---------------------------------------------------------------------------

const { Pool } = require("pg");

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "postgres",
  database: process.env.DB_NAME || "billing_db",
});

async function initDb(retries = 10, delayMs = 3000) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await pool.query("SELECT 1");

      await pool.query(`
        CREATE TABLE IF NOT EXISTS invoices (
          id             SERIAL PRIMARY KEY,
          appointment_id INT NOT NULL,
          amount         NUMERIC(10, 2) NOT NULL,
          status         VARCHAR(20) DEFAULT 'GENERATED',
          created_at     TIMESTAMP DEFAULT NOW()
        );
      `);

      console.log("Billing DB ready");
      return;
    } catch (err) {
      console.log(`DB not ready (attempt ${attempt}/${retries}): ${err.message}`);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw new Error("Could not connect to the database after several retries");
}

module.exports = { pool, initDb };
