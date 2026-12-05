const express  = require("express");
const helmet   = require("helmet");
const morgan   = require("morgan");
const bcrypt   = require("bcrypt");
const jwt      = require("jsonwebtoken");
const multer   = require("multer");
const path     = require("path");
const fs       = require("fs");
const rateLimit = require("express-rate-limit");
const { pool, initDb } = require("./db");
const { startGrpcServer } = require("./grpc-server");

const app  = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || "clinic_secret_key";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization')
  if (req.method === 'OPTIONS') return res.sendStatus(204)
  next()
})
app.use(morgan("combined"));
app.use(express.json());
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' }, contentSecurityPolicy: false }));

// Metrics counters (in-memory, reset on restart)
let _reqCount = 0, _errCount = 0;
const _startTime = Date.now();
app.use((req, res, next) => {
  if (req.path !== '/metrics') _reqCount++;
  res.on('finish', () => { if (req.path !== '/metrics' && res.statusCode >= 400) _errCount++; });
  next();
});

// Rate limiter: login/register — 20 attempts per 15 min per IP
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests, please try again later" },
});

// Serve uploaded avatars as static files
const UPLOAD_DIR = path.join(__dirname, "uploads", "avatars");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Multer — save avatar with user id as filename
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename:    (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB max
  fileFilter: (req, file, cb) => {
    const ALLOWED_EXT = /\.(jpg|jpeg|png|gif|webp)$/i;
    if (file.mimetype.startsWith("image/") && ALLOWED_EXT.test(file.originalname))
      cb(null, true);
    else
      cb(new Error("Only image files (jpg, jpeg, png, gif, webp) are allowed"));
  },
});

// --- Auth middleware -------------------------------------------------------
function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ message: "No token provided" });
  const token = header.split(" ")[1];
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role))
      return res.status(403).json({ message: "Access denied" });
    next();
  };
}

// --- Health & Metrics ------------------------------------------------------
app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "UP", service: "patient-service" });
  } catch {
    res.status(503).json({ status: "DOWN", service: "patient-service" });
  }
});

app.get("/metrics", (req, res) => {
  res.json({
    service: "patient-service",
    uptime_seconds: Math.floor((Date.now() - _startTime) / 1000),
    total_requests: _reqCount,
    total_errors:   _errCount,
  });
});

// --- AUTH: Register -------------------------------------------------------
app.post("/auth/register", authLimiter, async (req, res) => {
  try {
    const { name, email, password, role = "patient", age, gender, phone, license_no } = req.body;
    if (!name || !email || !password)
      return res.status(400).json({ message: "name, email and password are required" });
    if (!EMAIL_RE.test(email))
      return res.status(400).json({ message: "Invalid email format" });
    if (password.length < 6)
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    if (!['patient', 'doctor', 'admin'].includes(role))
      return res.status(400).json({ message: "role must be patient, doctor, or admin" });
    if (name.trim().length > 100)
      return res.status(400).json({ message: "Name must be 100 characters or fewer" });

    // Only an authenticated admin can create doctor or admin accounts
    if (role === "doctor" || role === "admin") {
      const header = req.headers.authorization;
      const token = header?.split(" ")[1];
      let caller;
      try { caller = jwt.verify(token, JWT_SECRET); } catch { caller = null; }
      if (!caller || caller.role !== "admin")
        return res.status(403).json({ message: "Only admins can create doctor or admin accounts" });
    }

    const exists = await pool.query("SELECT id FROM users WHERE email = $1", [email]);
    if (exists.rows.length > 0)
      return res.status(409).json({ message: "Email already registered" });

    const password_hash = await bcrypt.hash(password, 10);

    // Generate unique patient_id (PK + 4 alphanumeric) for patients only
    let patient_id = null;
    if (role === "patient") {
      const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
      let unique = false;
      while (!unique) {
        const rand = Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
        patient_id = `PK${rand}`;
        const check = await pool.query("SELECT id FROM users WHERE patient_id = $1", [patient_id]);
        if (check.rows.length === 0) unique = true;
      }
    }

    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, age, gender, phone, license_no, patient_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id, name, email, role, patient_id, created_at`,
      [name, email, password_hash, role, age || null, gender || null, phone || null, license_no || null, patient_id]
    );
    res.status(201).json({ message: "Registered successfully", user: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- AUTH: Login ----------------------------------------------------------
app.post("/auth/login", authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ message: "email and password are required" });
    if (!EMAIL_RE.test(email))
      return res.status(400).json({ message: "Invalid email format" });

    const result = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
    if (result.rows.length === 0)
      return res.status(401).json({ message: "Invalid email or password" });

    const user = result.rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid)
      return res.status(401).json({ message: "Invalid email or password" });

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, name: user.name },
      JWT_SECRET,
      { expiresIn: "8h" }
    );

    res.json({
      token,
      user: {
        id:         user.id,
        name:       user.name,
        email:      user.email,
        role:       user.role,
        patient_id: user.patient_id || null,
        avatar_url: user.avatar_url,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- AUTH: Me (current user) ----------------------------------------------
app.get("/auth/me", authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, name, email, role, age, gender, phone, license_no, avatar_url, created_at FROM users WHERE id = $1",
      [req.user.id]
    );
    if (result.rows.length === 0)
      return res.status(404).json({ message: "User not found" });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- USERS: List all (admin only) -----------------------------------------
app.get("/users", authenticate, authorize("admin"), async (req, res) => {
  try {
    const { role } = req.query; // ?role=doctor|patient|admin
    const query = role
      ? "SELECT id, name, email, role, age, gender, phone, license_no, avatar_url, created_at FROM users WHERE role = $1 ORDER BY id"
      : "SELECT id, name, email, role, age, gender, phone, license_no, avatar_url, created_at FROM users ORDER BY id";
    const result = await pool.query(query, role ? [role] : []);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- USERS: Get one -------------------------------------------------------
app.get("/users/:id", authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.role, u.age, u.gender, u.phone,
              u.patient_id, u.license_no, u.avatar_url, u.fees, u.experience, u.created_at,
              COALESCE(
                json_agg(json_build_object('id', s.id, 'name', s.name, 'description', s.description))
                FILTER (WHERE s.id IS NOT NULL), '[]'
              ) AS specializations
       FROM users u
       LEFT JOIN doctor_specializations ds ON ds.doctor_id = u.id
       LEFT JOIN specializations s ON s.id = ds.specialization_id
       WHERE u.id = $1
       GROUP BY u.id`,
      [req.params.id]
    );
    if (result.rows.length === 0)
      return res.status(404).json({ message: "User not found" });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- USERS: Upload avatar --------------------------------------------------
app.post("/users/:id/avatar", authenticate, upload.single("avatar"), async (req, res) => {
  try {
    const targetId = parseInt(req.params.id, 10);
    if (req.user.role !== "admin" && req.user.id !== targetId)
      return res.status(403).json({ message: "You can only update your own avatar" });
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });
    const avatarUrl = `/uploads/avatars/${req.file.filename}`;
    await pool.query("UPDATE users SET avatar_url = $1 WHERE id = $2", [avatarUrl, targetId]);
    res.json({ avatar_url: avatarUrl });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Lookup patient by patient_id (PK____)
app.get("/patients/lookup/:patient_id", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, name, age, gender, phone, email, patient_id FROM users WHERE patient_id = $1 AND role = 'patient'",
      [req.params.patient_id.toUpperCase()]
    );
    if (result.rows.length === 0)
      return res.status(404).json({ message: "Patient ID not found" });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update own profile (any authenticated user)
app.put("/auth/profile", authenticate, async (req, res) => {
  try {
    const { name, phone, age, gender } = req.body;
    const result = await pool.query(
      `UPDATE users SET
        name   = COALESCE($1, name),
        phone  = COALESCE($2, phone),
        age    = COALESCE($3, age),
        gender = COALESCE($4, gender)
       WHERE id = $5
       RETURNING id, name, email, role, age, gender, phone, license_no, avatar_url, patient_id`,
      [name || null, phone || null, age || null, gender || null, req.user.id]
    );
    res.json({ message: "Profile updated", user: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Change password (authenticated user only)
app.put("/auth/change-password", authenticate, async (req, res) => {
  try {
    const { current_password, new_password } = req.body
    if (!current_password || !new_password)
      return res.status(400).json({ message: "current_password and new_password are required" })
    if (new_password.length < 6)
      return res.status(400).json({ message: "New password must be at least 6 characters" })

    const result = await pool.query("SELECT password_hash FROM users WHERE id = $1", [req.user.id])
    if (result.rows.length === 0)
      return res.status(404).json({ message: "User not found" })

    const valid = await bcrypt.compare(current_password, result.rows[0].password_hash)
    if (!valid)
      return res.status(401).json({ message: "Current password is incorrect" })

    const new_hash = await bcrypt.hash(new_password, 10)
    await pool.query("UPDATE users SET password_hash = $1 WHERE id = $2", [new_hash, req.user.id])
    res.json({ message: "Password updated successfully" })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})


// Appointment service calls GET /patients/:id — we map it to users table
app.get("/patients", authenticate, authorize("admin"), async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, name, age, gender, phone, email, role, avatar_url, patient_id FROM users WHERE role = 'patient' ORDER BY id"
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/patients/:id", authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, patient_id, name, age, gender, phone, email, role FROM users WHERE id = $1",
      [req.params.id]
    );
    if (result.rows.length === 0)
      return res.status(404).json({ message: "Patient not found" });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Kept for backward compat — creates a patient-role user
app.post("/patients", authenticate, authorize("admin"), async (req, res) => {
  try {
    const { name, age, gender, phone } = req.body;
    if (!name || !age || !gender) return res.status(400).json({ message: "name, age, and gender are required" });
    const email = req.body.email || `patient_${Date.now()}@clinic.local`;
    const password_hash = await bcrypt.hash(phone || "changeme123", 10);

    // Generate unique patient_id (same logic as /auth/register)
    let patient_id = null;
    for (let i = 0; i < 10; i++) {
      const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
      const candidate = `PK${rand}`;
      const check = await pool.query("SELECT id FROM users WHERE patient_id = $1", [candidate]);
      if (check.rows.length === 0) { patient_id = candidate; break; }
    }

    const result = await pool.query(
      `INSERT INTO users (name, age, gender, phone, email, password_hash, role, patient_id)
       VALUES ($1, $2, $3, $4, $5, $6, 'patient', $7) RETURNING id, name, age, gender, phone, email, role, patient_id`,
      [name, age, gender, phone || null, email, password_hash, patient_id]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- SPECIALIZATIONS: List all --------------------------------------------
app.get("/specializations", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM specializations ORDER BY name");
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- SPECIALIZATIONS: Create (admin only) ---------------------------------
app.post("/specializations", authenticate, authorize("admin"), async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ message: "name is required" });
    const result = await pool.query(
      "INSERT INTO specializations (name, description) VALUES ($1, $2) RETURNING *",
      [name, description || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/specializations/:id", authenticate, authorize("admin"), async (req, res) => {
  try {
    await pool.query("DELETE FROM doctor_specializations WHERE specialization_id = $1", [req.params.id]);
    const result = await pool.query("DELETE FROM specializations WHERE id = $1 RETURNING id", [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ message: "Specialization not found" });
    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- DOCTOR SPECIALIZATIONS: Assign ---------------------------------------
app.post("/users/:id/specializations", authenticate, authorize("admin"), async (req, res) => {
  try {
    const { specialization_ids } = req.body; // array of IDs
    // Remove existing and re-insert
    await pool.query("DELETE FROM doctor_specializations WHERE doctor_id = $1", [req.params.id]);
    for (const sid of specialization_ids) {
      await pool.query(
        "INSERT INTO doctor_specializations (doctor_id, specialization_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
        [req.params.id, sid]
      );
    }
    res.json({ message: "Specializations updated" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- DOCTORS: List all with specializations --------------------------------
app.get("/doctors", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.email, u.license_no, u.avatar_url, u.fees, u.experience,
              COALESCE(
                json_agg(json_build_object('id', s.id, 'name', s.name))
                FILTER (WHERE s.id IS NOT NULL), '[]'
              ) AS specializations
       FROM users u
       LEFT JOIN doctor_specializations ds ON ds.doctor_id = u.id
       LEFT JOIN specializations s ON s.id = ds.specialization_id
       WHERE u.role = 'doctor'
       GROUP BY u.id
       ORDER BY u.name`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update doctor (admin only)
app.put("/users/:id", authenticate, authorize("admin"), async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, license_no, age, gender, phone, fees, experience } = req.body;
    const result = await pool.query(
      `UPDATE users SET
        name       = COALESCE($1, name),
        email      = COALESCE($2, email),
        license_no = COALESCE($3, license_no),
        age        = COALESCE($4, age),
        gender     = COALESCE($5, gender),
        phone      = COALESCE($6, phone),
        fees       = COALESCE($7, fees),
        experience = COALESCE($8, experience)
       WHERE id = $9 AND role = 'doctor'
       RETURNING id, name, email, role, license_no, age, gender, phone, avatar_url, fees, experience`,
      [name||null, email||null, license_no||null, age||null, gender||null, phone||null, fees||null, experience||null, id]
    );
    if (result.rows.length === 0)
      return res.status(404).json({ message: "Doctor not found" });
    res.json({ message: "Doctor updated", user: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete doctor (admin only)
app.delete("/users/:id", authenticate, authorize("admin"), async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      "DELETE FROM users WHERE id = $1 AND role = 'doctor' RETURNING id, name",
      [id]
    );
    if (result.rows.length === 0)
      return res.status(404).json({ message: "Doctor not found" });
    res.json({ message: `Dr. ${result.rows[0].name} deleted` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- DOCTOR SLOTS: Get slots for a doctor (public) -------------------------
app.get("/doctors/:id/slots", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, day_of_week, start_time, end_time FROM doctor_slots WHERE doctor_id = $1 ORDER BY day_of_week, start_time",
      [req.params.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /doctors/me — doctor updates own fees/experience
app.put("/doctors/me", authenticate, authorize("doctor"), async (req, res) => {
  try {
    const { fees, experience } = req.body;
    const result = await pool.query(
      `UPDATE users SET
        fees       = COALESCE($1, fees),
        experience = COALESCE($2, experience)
       WHERE id = $3
       RETURNING id, name, email, role, license_no, fees, experience, avatar_url`,
      [fees ?? null, experience ?? null, req.user.id]
    );
    res.json({ message: "Profile updated", user: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- DOCTOR SLOTS: Add a slot (doctor only) --------------------------------
app.post("/doctors/me/slots", authenticate, authorize("doctor"), async (req, res) => {
  try {
    const { day_of_week, start_time, end_time } = req.body;
    const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
    if (!day_of_week || !start_time || !end_time)
      return res.status(400).json({ message: "day_of_week, start_time and end_time are required" });
    if (!DAYS.includes(day_of_week))
      return res.status(400).json({ message: "day_of_week must be a full day name e.g. Monday" });
    if (start_time >= end_time)
      return res.status(400).json({ message: "start_time must be before end_time" });
    const result = await pool.query(
      `INSERT INTO doctor_slots (doctor_id, day_of_week, start_time, end_time)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (doctor_id, day_of_week, start_time) DO NOTHING
       RETURNING id, day_of_week, start_time, end_time`,
      [req.user.id, day_of_week, start_time, end_time]
    );
    if (result.rows.length === 0)
      return res.status(409).json({ message: "Slot already exists for that day and start time" });
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- DOCTOR SLOTS: Delete a slot (doctor only, own slots) ------------------
app.delete("/doctors/me/slots/:id", authenticate, authorize("doctor"), async (req, res) => {
  try {
    const result = await pool.query(
      "DELETE FROM doctor_slots WHERE id = $1 AND doctor_id = $2 RETURNING id",
      [req.params.id, req.user.id]
    );
    if (result.rows.length === 0)
      return res.status(404).json({ message: "Slot not found or not yours" });
    res.json({ message: "Slot deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Blocked dates -----------------------------------------------------------
// GET  /doctors/:id/blocked-dates  — public
app.get("/doctors/:id/blocked-dates", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, from_date, to_date, reason FROM doctor_blocked_dates WHERE doctor_id = $1 ORDER BY from_date",
      [req.params.id]
    );
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /doctors/me/blocked-dates  — doctor only
app.post("/doctors/me/blocked-dates", authenticate, authorize("doctor"), async (req, res) => {
  const { from_date, to_date, reason } = req.body;
  if (!from_date || !to_date) return res.status(400).json({ message: "from_date and to_date are required" });
  if (from_date > to_date) return res.status(400).json({ message: "from_date must be on or before to_date" });
  try {
    const result = await pool.query(
      "INSERT INTO doctor_blocked_dates (doctor_id, from_date, to_date, reason) VALUES ($1, $2, $3, $4) RETURNING *",
      [req.user.id, from_date, to_date, reason || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /doctors/me/blocked-dates/:id  — doctor only
app.delete("/doctors/me/blocked-dates/:id", authenticate, authorize("doctor"), async (req, res) => {
  try {
    const result = await pool.query(
      "DELETE FROM doctor_blocked_dates WHERE id = $1 AND doctor_id = $2 RETURNING id",
      [req.params.id, req.user.id]
    );
    if (result.rows.length === 0)
      return res.status(404).json({ message: "Blocked date not found or not yours" });
    res.json({ message: "Blocked date removed" });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

initDb()
  .then(() => {
    startGrpcServer();
    app.listen(PORT, () => console.log(`Patient Service running on port ${PORT}`));
  })
  .catch((err) => {
    console.error("Failed to start Patient Service:", err.message);
    process.exit(1);
  });
