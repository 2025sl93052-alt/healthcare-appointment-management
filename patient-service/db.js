// ---------------------------------------------------------------------------
// Database setup for the Patient Service.
// Creates a connection "pool" to this service's OWN Postgres database and,
// on startup, creates the patients table if it doesn't exist and seeds a
// couple of sample rows. Doing this in code means the app is self-initialising
// -- no manual phpMyAdmin/psql steps -- so `docker compose up` just works.
// ---------------------------------------------------------------------------

const { Pool } = require("pg");

// All connection details come from environment variables so the SAME code
// works locally (localhost) and inside Docker/Kubernetes (service names).
const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "postgres",
  database: process.env.DB_NAME || "patient_db",
});

// When the service starts, Postgres may not be ready yet (especially in
// containers). So we retry the first connection a few times before giving up.
async function initDb(retries = 10, delayMs = 3000) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await pool.query("SELECT 1"); // simple "are you awake?" check

      await pool.query(`
        CREATE TABLE IF NOT EXISTS patients (
          id     SERIAL PRIMARY KEY,
          name   VARCHAR(100) NOT NULL,
          age    INT,
          gender VARCHAR(10),
          phone  VARCHAR(20)
        );
      `);

      // Seed sample patients only if the table is empty.
      const { rows } = await pool.query("SELECT COUNT(*) FROM patients");
      if (parseInt(rows[0].count, 10) === 0) {
        await pool.query(`
          INSERT INTO patients (name, age, gender, phone) VALUES
          ('Rahul Sharma', 34, 'Male',   '9876543210'),
          ('Priya Nair',   28, 'Female', '9123456780');
        `);
        console.log("Seeded sample patients");
      }

      console.log("Patient DB ready");
      return;
    } catch (err) {
      console.log(`DB not ready (attempt ${attempt}/${retries}): ${err.message}`);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw new Error("Could not connect to the database after several retries");
}

module.exports = { pool, initDb };
