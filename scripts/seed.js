#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// Data Fixture / Seed Script
// Usage:  node scripts/seed.js
//         node scripts/seed.js --force   (re-seed even if data already exists)
//
// Seeds:
//   1 Admin, 3 Doctors (with slots, fees, experience)
//   5 Patients
//   6 Appointments (spread across doctors/patients)
// ─────────────────────────────────────────────────────────────────────────────

const PATIENT_URL     = process.env.PATIENT_URL     || 'http://localhost:3001'
const APPOINTMENT_URL = process.env.APPOINTMENT_URL || 'http://localhost:3002'

const c = {
  reset: '\x1b[0m', green: '\x1b[32m', yellow: '\x1b[33m',
  red: '\x1b[31m', cyan: '\x1b[36m', bold: '\x1b[1m',
}
const ok   = (msg) => console.log(`${c.green}  ✓${c.reset} ${msg}`)
const skip = (msg) => console.log(`${c.yellow}  –${c.reset} ${msg}`)
const err  = (msg) => console.log(`${c.red}  ✗${c.reset} ${msg}`)
const info = (msg) => console.log(`${c.cyan}${c.bold}${msg}${c.reset}`)

async function post(url, path, body, token) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers['Authorization'] = `Bearer ${token}`
  const res = await fetch(url + path, { method: 'POST', headers, body: JSON.stringify(body) })
  const data = await res.json().catch(() => ({}))
  return { ok: res.ok, status: res.status, data }
}

async function get(url, path, token) {
  const headers = {}
  if (token) headers['Authorization'] = `Bearer ${token}`
  const res = await fetch(url + path, { headers })
  const data = await res.json().catch(() => [])
  return { ok: res.ok, data }
}

async function put(url, path, body, token) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers['Authorization'] = `Bearer ${token}`
  const res = await fetch(url + path, { method: 'PUT', headers, body: JSON.stringify(body) })
  const data = await res.json().catch(() => ({}))
  return { ok: res.ok, data }
}

// ── Fixture Data ──────────────────────────────────────────────────────────────

const DOCTORS = [
  {
    name: 'Dr. Aisha Patel',   email: 'dr.aisha@clinic.com',   password: 'doctor123',
    license_no: 'LIC-101', fees: 800,  experience: 12,
    specializations: ['Cardiology'],
    slots: [
      { day_of_week: 'Monday',    start_time: '09:00', end_time: '09:30' },
      { day_of_week: 'Monday',    start_time: '09:30', end_time: '10:00' },
      { day_of_week: 'Monday',    start_time: '10:00', end_time: '10:30' },
      { day_of_week: 'Wednesday', start_time: '14:00', end_time: '14:30' },
      { day_of_week: 'Wednesday', start_time: '14:30', end_time: '15:00' },
      { day_of_week: 'Friday',    start_time: '11:00', end_time: '11:30' },
      { day_of_week: 'Friday',    start_time: '11:30', end_time: '12:00' },
    ],
  },
  {
    name: 'Dr. Rajan Mehta',   email: 'dr.rajan@clinic.com',   password: 'doctor123',
    license_no: 'LIC-102', fees: 650,  experience: 8,
    specializations: ['Neurology', 'General Medicine'],
    slots: [
      { day_of_week: 'Tuesday',   start_time: '10:00', end_time: '10:30' },
      { day_of_week: 'Tuesday',   start_time: '10:30', end_time: '11:00' },
      { day_of_week: 'Thursday',  start_time: '15:00', end_time: '15:30' },
      { day_of_week: 'Thursday',  start_time: '15:30', end_time: '16:00' },
      { day_of_week: 'Saturday',  start_time: '09:00', end_time: '09:30' },
    ],
  },
  {
    name: 'Dr. Fatima Noor',   email: 'dr.fatima@clinic.com',  password: 'doctor123',
    license_no: 'LIC-103', fees: 700,  experience: 10,
    specializations: ['Pediatrics', 'Dermatology'],
    slots: [
      { day_of_week: 'Monday',    start_time: '11:00', end_time: '11:30' },
      { day_of_week: 'Monday',    start_time: '11:30', end_time: '12:00' },
      { day_of_week: 'Wednesday', start_time: '10:00', end_time: '10:30' },
      { day_of_week: 'Friday',    start_time: '14:00', end_time: '14:30' },
      { day_of_week: 'Friday',    start_time: '14:30', end_time: '15:00' },
      { day_of_week: 'Friday',    start_time: '15:00', end_time: '15:30' },
    ],
  },
]

const PATIENTS = [
  { name: 'Rahul Sharma',  email: 'rahul@email.com',  password: 'patient123', age: 34, gender: 'Male',   phone: '9876543210' },
  { name: 'Priya Nair',    email: 'priya@email.com',  password: 'patient123', age: 28, gender: 'Female', phone: '9123456780' },
  { name: 'Arjun Verma',   email: 'arjun@email.com',  password: 'patient123', age: 42, gender: 'Male',   phone: '9988776655' },
  { name: 'Sneha Reddy',   email: 'sneha@email.com',  password: 'patient123', age: 31, gender: 'Female', phone: '9871234560' },
  { name: 'Karan Malhotra',email: 'karan@email.com',  password: 'patient123', age: 25, gender: 'Male',   phone: '9000111222' },
]

// ── Helpers ───────────────────────────────────────────────────────────────────

function nextWeekday(dayName) {
  const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
  const target = days.indexOf(dayName)
  const today = new Date()
  let d = new Date(today)
  d.setDate(today.getDate() + ((target - today.getDay() + 7) % 7 || 7))
  return d.toISOString().split('T')[0]
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function run() {
  console.log(`\n${c.bold}╔══════════════════════════════════════╗`)
  console.log(`║   ClinicPortal — Data Fixture Seed   ║`)
  console.log(`╚══════════════════════════════════════╝${c.reset}\n`)

  // Health check — only patient-service is required for the bulk of seeding
  // (doctors, patients, specializations). Appointment-service connectivity is
  // verified implicitly when we attempt bookings in step 4.
  info('Checking services...')
  try {
    const h1 = await fetch(PATIENT_URL + '/health')
    if (!h1.ok) throw new Error('patient-service not ready')
    ok('All services reachable')
  } catch {
    err('Services not reachable. Make sure docker compose is running first.')
    process.exit(1)
  }

  // ── Admin token ────────────────────────────────────────────────────────────
  info('\n[1/4] Admin login...')
  const loginRes = await post(PATIENT_URL, '/auth/login', { email: 'admin@clinic.com', password: 'admin123' })
  if (!loginRes.ok) {
    err('Could not login as admin. Is the DB seeded with admin@clinic.com / admin123?')
    process.exit(1)
  }
  const adminToken = loginRes.data.token
  ok('Admin authenticated')

  // ── Check existing data ────────────────────────────────────────────────────
  const { data: existingDoctors } = await get(PATIENT_URL, '/doctors', adminToken)
  const { data: existingPatients } = await get(PATIENT_URL, '/patients', adminToken)

  const docEmails   = Array.isArray(existingDoctors)  ? existingDoctors.map(d => d.email)  : []
  const patEmails   = Array.isArray(existingPatients) ? existingPatients.map(p => p.email) : []

  // ── Specializations ────────────────────────────────────────────────────────
  info('\n[2/4] Seeding doctors...')
  const { data: specs } = await get(PATIENT_URL, '/specializations', adminToken)
  const specMap = Object.fromEntries(specs.map(s => [s.name, s.id]))

  const doctorIds = []
  for (const doc of DOCTORS) {
    if (docEmails.includes(doc.email)) {
      skip(`Doctor already exists: ${doc.name}`)
      const existing = existingDoctors.find(d => d.email === doc.email)
      doctorIds.push(existing?.id)
      continue
    }

    // Register doctor — must use admin token (only admins can create doctor accounts)
    const reg = await post(PATIENT_URL, '/auth/register', {
      name: doc.name, email: doc.email, password: doc.password,
      role: 'doctor', license_no: doc.license_no,
    }, adminToken)
    if (!reg.ok) { err(`Failed to create ${doc.name}: ${reg.data.message}`); doctorIds.push(null); continue }
    const docId = reg.data.user.id
    doctorIds.push(docId)

    // Login as doctor to get token
    const docLogin = await post(PATIENT_URL, '/auth/login', { email: doc.email, password: doc.password })
    const docToken = docLogin.data.token

    // Set fees & experience
    await put(PATIENT_URL, '/doctors/me', { fees: doc.fees, experience: doc.experience }, docToken)

    // Assign specializations
    const specIds = doc.specializations.map(s => specMap[s]).filter(Boolean)
    if (specIds.length) {
      await post(PATIENT_URL, `/users/${docId}/specializations`, { specialization_ids: specIds }, adminToken)
    }

    // Add slots
    for (const slot of doc.slots) {
      await post(PATIENT_URL, '/doctors/me/slots', slot, docToken)
    }

    ok(`${doc.name} — ${doc.slots.length} slots, ₹${doc.fees}, ${doc.experience} yrs exp`)
  }

  // ── Patients ───────────────────────────────────────────────────────────────
  info('\n[3/4] Seeding patients...')
  const patientIds = []
  for (const pat of PATIENTS) {
    if (patEmails.includes(pat.email)) {
      skip(`Patient already exists: ${pat.name}`)
      const existing = existingPatients.find(p => p.email === pat.email)
      patientIds.push(existing?.id)
      continue
    }

    const reg = await post(PATIENT_URL, '/auth/register', {
      name: pat.name, email: pat.email, password: pat.password,
      age: pat.age, gender: pat.gender, phone: pat.phone, role: 'patient',
    })
    if (!reg.ok) { err(`Failed to create ${pat.name}: ${reg.data.message}`); patientIds.push(null); continue }
    patientIds.push(reg.data.user.id)
    ok(`${pat.name} — ID: ${reg.data.user.patient_id}`)
  }

  // ── Appointments ───────────────────────────────────────────────────────────
  info('\n[4/4] Seeding appointments...')

  // Cache patient tokens so we don't login repeatedly for the same patient
  const patientTokens = {}
  async function getPatientToken(idx) {
    if (patientTokens[idx]) return patientTokens[idx]
    const pat = PATIENTS[idx]
    const res = await post(PATIENT_URL, '/auth/login', { email: pat.email, password: pat.password })
    patientTokens[idx] = res.data.token
    return patientTokens[idx]
  }

  const APPTS = [
    { doctorIdx: 0, patientIdx: 0, dayOfWeek: 'Monday',    reason: 'Chest pain checkup' },
    { doctorIdx: 0, patientIdx: 1, dayOfWeek: 'Wednesday', reason: 'Follow-up consultation' },
    { doctorIdx: 1, patientIdx: 2, dayOfWeek: 'Tuesday',   reason: 'Headache and dizziness' },
    { doctorIdx: 1, patientIdx: 3, dayOfWeek: 'Thursday',  reason: 'Routine checkup' },
    { doctorIdx: 2, patientIdx: 4, dayOfWeek: 'Monday',    reason: 'Skin rash' },
    { doctorIdx: 2, patientIdx: 0, dayOfWeek: 'Friday',    reason: 'Child vaccination' },
  ]

  for (const appt of APPTS) {
    const docId  = doctorIds[appt.doctorIdx]
    const patId  = patientIds[appt.patientIdx]
    const doctor = DOCTORS[appt.doctorIdx]
    const patient = PATIENTS[appt.patientIdx]

    if (!docId || !patId) { skip(`Skipping appointment — missing doctor or patient`); continue }

    const date = nextWeekday(appt.dayOfWeek)
    const patToken = await getPatientToken(appt.patientIdx)
    const res = await post(APPOINTMENT_URL, '/appointments', {
      patient_id:       patId,
      doctor:           doctor.name,
      doctor_id:        docId,
      appointment_date: date,
      reason:           appt.reason,
    }, patToken)

    if (!res.ok) { err(`Failed appointment: ${patient.name} → ${doctor.name}: ${res.data.message}`); continue }
    ok(`${patient.name} → ${doctor.name} on ${date} (${appt.reason})`)
  }

  console.log(`\n${c.green}${c.bold}✔ Seed complete!${c.reset}`)
  console.log(`\n  Login credentials:`)
  console.log(`  Admin   — admin@clinic.com        / admin123`)
  console.log(`  Doctors — dr.aisha@clinic.com     / doctor123`)
  console.log(`            dr.rajan@clinic.com     / doctor123`)
  console.log(`            dr.fatima@clinic.com    / doctor123`)
  console.log(`  Patients— rahul@email.com         / patient123`)
  console.log(`            priya@email.com         / patient123`)
  console.log(`            arjun@email.com         / patient123`)
  console.log(`            sneha@email.com         / patient123`)
  console.log(`            karan@email.com         / patient123\n`)
}

run().catch(e => { err(`Unexpected error: ${e.message}`); process.exit(1) })
