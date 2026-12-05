const { Pool } = require("pg");
const bcrypt = require("bcrypt");

const pool = new Pool({
  host:     process.env.DB_HOST     || "localhost",
  port:     process.env.DB_PORT     || 5432,
  user:     process.env.DB_USER     || "postgres",
  password: process.env.DB_PASSWORD || "postgres",
  database: process.env.DB_NAME     || "patient_db",
});

async function initDb(retries = 10, delayMs = 3000) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await pool.query("SELECT 1");

      // ENUM type — create only if it doesn't exist
      await pool.query(`
        DO $$ BEGIN
          CREATE TYPE user_role AS ENUM ('patient', 'doctor', 'admin');
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
      `);

      // users table (renamed from patients)
      await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id            SERIAL PRIMARY KEY,
          patient_id    VARCHAR(10) UNIQUE,
          name          VARCHAR(100) NOT NULL,
          age           INT,
          gender        VARCHAR(10),
          phone         VARCHAR(20),
          email         VARCHAR(100) UNIQUE NOT NULL,
          password_hash VARCHAR(255) NOT NULL,
          role          user_role NOT NULL DEFAULT 'patient',
          license_no    VARCHAR(50),
          avatar_url    VARCHAR(255),
          created_at    TIMESTAMP DEFAULT NOW()
        );
      `);

      // Add patient_id column if it doesn't exist (for existing DBs)
      await pool.query(`
        ALTER TABLE users ADD COLUMN IF NOT EXISTS patient_id VARCHAR(10) UNIQUE;
      `);
      await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS fees INT`);
      await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS experience INT`);

      // specializations lookup table
      await pool.query(`
        CREATE TABLE IF NOT EXISTS specializations (
          id          SERIAL PRIMARY KEY,
          name        VARCHAR(100) NOT NULL UNIQUE,
          description TEXT
        );
      `);

      // doctor_specializations junction table (many-to-many)
      await pool.query(`
        CREATE TABLE IF NOT EXISTS doctor_specializations (
          doctor_id         INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          specialization_id INT NOT NULL REFERENCES specializations(id) ON DELETE CASCADE,
          PRIMARY KEY (doctor_id, specialization_id)
        );
      `);

      // doctor_slots — weekly availability defined by the doctor
      await pool.query(`
        CREATE TABLE IF NOT EXISTS doctor_slots (
          id           SERIAL PRIMARY KEY,
          doctor_id    INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          day_of_week  VARCHAR(10) NOT NULL,
          start_time   TIME NOT NULL,
          end_time     TIME NOT NULL,
          UNIQUE (doctor_id, day_of_week, start_time)
        );
      `);

      // doctor_blocked_dates — date ranges the doctor is unavailable
      await pool.query(`
        CREATE TABLE IF NOT EXISTS doctor_blocked_dates (
          id         SERIAL PRIMARY KEY,
          doctor_id  INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          from_date  DATE NOT NULL,
          to_date    DATE NOT NULL,
          reason     VARCHAR(200)
        );
      `);

      // Seed specializations if empty
      const { rows: specRows } = await pool.query("SELECT COUNT(*) FROM specializations");
      if (parseInt(specRows[0].count, 10) === 0) {
        await pool.query(`
          INSERT INTO specializations (name, description) VALUES
          ('Cardiology',      'Heart and cardiovascular system'),
          ('Neurology',       'Brain and nervous system'),
          ('Pediatrics',      'Children health and development'),
          ('Orthopedics',     'Bones, joints and muscles'),
          ('Dermatology',     'Skin, hair and nails'),
          ('General Medicine','General health and primary care');
        `);
        console.log("Seeded specializations");
      }

      // Seed default users if empty
      const { rows: userRows } = await pool.query("SELECT COUNT(*) FROM users");
      if (parseInt(userRows[0].count, 10) === 0) {
        const adminHash  = await bcrypt.hash("admin123",   10);
        const doctorHash = await bcrypt.hash("doctor123",  10);
        const patientHash= await bcrypt.hash("patient123", 10);

        await pool.query(`
          INSERT INTO users (name, email, password_hash, role, license_no) VALUES
          ('Admin User',  'admin@clinic.com',   $1, 'admin',  NULL),
          ('Dr. Smith',   'dr.smith@clinic.com',$2, 'doctor', 'LIC-001'),
          ('Dr. Johnson', 'dr.johnson@clinic.com',$2, 'doctor','LIC-002')
        `, [adminHash, doctorHash]);

        await pool.query(`
          INSERT INTO users (name, age, gender, phone, email, password_hash, role, patient_id) VALUES
          ('Rahul Sharma', 34, 'Male',   '9876543210', 'rahul@email.com',  $1, 'patient', 'PKRA34'),
          ('Priya Nair',   28, 'Female', '9123456780', 'priya@email.com',  $1, 'patient', 'PKPR28')
        `, [patientHash]);

        // Link Dr. Smith to Cardiology and Neurology
        const smith   = await pool.query("SELECT id FROM users WHERE email='dr.smith@clinic.com'");
        const johnson = await pool.query("SELECT id FROM users WHERE email='dr.johnson@clinic.com'");
        const cardio  = await pool.query("SELECT id FROM specializations WHERE name='Cardiology'");
        const neuro   = await pool.query("SELECT id FROM specializations WHERE name='Neurology'");
        const peds    = await pool.query("SELECT id FROM specializations WHERE name='Pediatrics'");

        await pool.query(`
          INSERT INTO doctor_specializations (doctor_id, specialization_id) VALUES
          ($1, $2), ($1, $3), ($4, $5)
        `, [smith.rows[0].id, cardio.rows[0].id, neuro.rows[0].id, johnson.rows[0].id, peds.rows[0].id]);

        console.log("Seeded default users");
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
