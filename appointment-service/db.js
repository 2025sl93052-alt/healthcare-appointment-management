// ---------------------------------------------------------------------------
// Database setup for the Appointment Service (its own database: appointment_db).
// ---------------------------------------------------------------------------

const { Pool } = require("pg");

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "postgres",
  database: process.env.DB_NAME || "appointment_db",
});

async function initDb(retries = 10, delayMs = 3000) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await pool.query("SELECT 1");

      await pool.query(`
        CREATE TABLE IF NOT EXISTS appointments (
          id               SERIAL PRIMARY KEY,
          patient_id       INT NOT NULL,
          doctor           VARCHAR(100),
          appointment_date VARCHAR(50),
          status           VARCHAR(20) DEFAULT 'BOOKED',
          created_at       TIMESTAMP DEFAULT NOW()
        );
      `);

      console.log("Appointment DB ready");
      return;
    } catch (err) {
      console.log(`DB not ready (attempt ${attempt}/${retries}): ${err.message}`);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw new Error("Could not connect to the database after several retries");
}

module.exports = { pool, initDb };
