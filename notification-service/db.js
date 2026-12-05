// ---------------------------------------------------------------------------
// Database setup for the Notification Service (its own database: notification_db).
// ---------------------------------------------------------------------------

const { Pool } = require("pg");

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "postgres",
  database: process.env.DB_NAME || "notification_db",
});

async function initDb(retries = 10, delayMs = 3000) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await pool.query("SELECT 1");

      await pool.query(`
        CREATE TABLE IF NOT EXISTS notifications (
          id             SERIAL PRIMARY KEY,
          appointment_id INT,
          patient_id     VARCHAR(10),
          doctor_id      INT,
          message        TEXT,
          created_at     TIMESTAMP DEFAULT NOW()
        );
      `);
      await pool.query(`ALTER TABLE notifications ADD COLUMN IF NOT EXISTS doctor_id INT`);

      console.log("Notification DB ready");
      return;
    } catch (err) {
      console.log(`DB not ready (attempt ${attempt}/${retries}): ${err.message}`);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw new Error("Could not connect to the database after several retries");
}

module.exports = { pool, initDb };
