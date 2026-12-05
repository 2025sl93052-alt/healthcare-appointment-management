# ClinicPortal — Healthcare Appointment Management

> Built as part of the BITS Pilani WILP assignment on microservices architecture.

A microservices-based clinic appointment system built with Node.js, React, PostgreSQL, and RabbitMQ. Patients can book appointments with doctors, doctors manage their schedules, and admins oversee the entire system.

---

## Architecture

```
frontend (React + Vite)   →   patient-service   :3001   (users, doctors, auth)
                          →   appointment-service :3002   (appointments, slots)
                          →   billing-service     :3003   (invoices)
                          →   notification-service:3004   (async notifications)

appointment-service  →  RabbitMQ  →  notification-service
```

Each service has its own PostgreSQL database. Services communicate via HTTP for synchronous calls and RabbitMQ for async events (e.g. appointment created → notification sent).

---

## Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| Docker | 24+ | with Docker Compose v2 |
| Node.js | 20+ | only needed to run the seed script |

---

## Quick Start

### 1. Clone the repository

```bash
git clone <repo-url>
cd healthcare-appointment-management
```

### 2. Start all services

```bash
docker compose up --build
```

This starts 4 PostgreSQL databases, RabbitMQ, all 4 backend services, and the frontend. The first build takes 2–3 minutes. Each service automatically runs its database migrations on startup — no manual SQL needed.

Wait until you see all services report healthy. You can verify:

```bash
curl http://localhost:3001/health   # patient-service
curl http://localhost:3002/health   # appointment-service
curl http://localhost:3003/health   # billing-service
curl http://localhost:3004/health   # notification-service
```

Then open [http://localhost:5173](http://localhost:5173) in your browser.

### 3. Seed demo data

The seed script inserts 3 doctors, 5 patients, and 6 appointments so there is something to explore immediately.

```bash
node scripts/seed.js
```

Output looks like:

```
╔══════════════════════════════════════╗
║   ClinicPortal — Data Fixture Seed   ║
╚══════════════════════════════════════╝

Checking services...
  ✓ All services reachable

[1/4] Admin login...
  ✓ Admin authenticated

[2/4] Seeding doctors...
  ✓ Dr. Aisha Patel — 7 slots, ₹800, 12 yrs exp
  ✓ Dr. Rajan Mehta — 5 slots, ₹650, 8 yrs exp
  ✓ Dr. Fatima Noor — 6 slots, ₹700, 10 yrs exp

[3/4] Seeding patients...
  ✓ Rahul Sharma — ID: PAT-XXXX
  ...

[4/4] Seeding appointments...
  ✓ Rahul Sharma → Dr. Aisha Patel on 2026-12-07 (Chest pain checkup)
  ...

✔ Seed complete!
```

The script is **idempotent** — running it again skips existing records and only creates what is missing.

### 4. Frontend development (optional)

The frontend is included in `docker compose up --build` and served at [http://localhost:5173](http://localhost:5173). If you want hot-reload during frontend development, run it outside Docker instead:

```bash
cd frontend
npm install
npm run dev
```

> Note: stop the `frontend` container first (`docker compose stop frontend`) to avoid a port conflict on 5173.

---

## Login Credentials

Run `node scripts/seed.js` — all credentials are printed at the end of its output.

> The admin account is created automatically on first startup by `patient-service`. All other accounts are created by the seed script.

---

## What Each Role Can Do

**Patient**
- Browse doctors by specialization, view their fees and experience
- Book appointments by picking an available date and time slot
- View and reschedule upcoming appointments (slot picker shows only available slots)
- Download PDF invoices for any appointment

**Doctor**
- View their own appointment schedule
- Manage weekly availability slots (add/remove time slots per day)
- Edit their profile including consultation fees and years of experience
- View their patient list

**Admin**
- Full user management — view, create, edit, and delete doctors and patients
- Manage specializations
- Overview of all appointments across the system
- Manage doctor slots and blocked dates

---

## Project Structure

```
healthcare-appointment-management/
├── docker-compose.yml          # full local stack
├── package.json                # root — exposes npm run seed
├── scripts/
│   └── seed.js                 # data fixture / seed script
├── frontend/                   # React 19 + Vite + Tailwind CSS
│   └── src/
│       ├── App.jsx             # layout, routing, auth
│       ├── api.js              # typed API client
│       └── components/
│           ├── Homepage.jsx    # patient booking flow
│           ├── pages.jsx       # all dashboard pages
│           └── LoginPage.jsx
├── patient-service/            # :3001 — users, auth, doctors, slots
├── appointment-service/        # :3002 — appointments, booked-slot checks
├── billing-service/            # :3003 — invoices
└── notification-service/       # :3004 — RabbitMQ consumer, notifications
```

---

## Service API Reference

### patient-service — `localhost:3001`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth/register` | — | Register a new patient |
| POST | `/auth/login` | — | Login, returns JWT |
| GET | `/auth/me` | JWT | Current user profile |
| PUT | `/auth/profile` | JWT | Update own profile |
| PUT | `/auth/change-password` | JWT | Change password |
| GET | `/doctors` | JWT | List all doctors |
| GET | `/doctors/:id/slots` | JWT | Doctor's available slots |
| POST | `/doctors/me/slots` | Doctor | Add a slot |
| DELETE | `/doctors/me/slots/:id` | Doctor | Remove a slot |
| PUT | `/doctors/me` | Doctor | Update fees & experience |
| GET | `/specializations` | JWT | List specializations |
| GET | `/patients` | Admin | List all patients |
| POST | `/patients` | Admin | Create a patient manually |
| GET | `/users/:id` | JWT | Get any user by ID |
| PUT | `/users/:id` | Admin | Update any user |

### appointment-service — `localhost:3002`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/appointments` | JWT | List appointments (filtered by role) |
| POST | `/appointments` | JWT | Book an appointment |
| PUT | `/appointments/:id` | JWT | Reschedule an appointment |
| DELETE | `/appointments/:id` | JWT | Cancel an appointment |
| GET | `/appointments/booked-slots` | JWT | `?doctor_id=X&date=Y` — taken slot IDs |

### billing-service — `localhost:3003`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/invoices` | — | Create invoice (internal — called by appointment-service) |
| GET | `/invoices` | JWT | List all invoices |
| GET | `/invoices/by-appointment/:appointmentId` | JWT | Get invoice for an appointment |
| GET | `/invoices/:id` | JWT | Get invoice by invoice ID |

### notification-service — `localhost:3004`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/notifications` | JWT | List notifications for current user |

---

## Development

### Rebuilding a single service after code changes

The backend services run inside Docker. After editing a service's code, rebuild only that service:

```bash
docker compose up -d --build patient-service
docker compose up -d --build appointment-service
docker compose up -d --build billing-service
docker compose up -d --build notification-service
```

### Frontend hot-reload

The frontend runs with Vite outside Docker (`npm run dev`), so changes are reflected immediately without rebuilding.

### Resetting all data

```bash
docker compose down -v        # stops containers AND deletes all database volumes
docker compose up --build     # fresh start
node scripts/seed.js          # re-seed
```

### Environment variables

All backend config is in `docker-compose.yml` via environment variables. For local overrides, create a `.env` file at the project root:

```env
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
JWT_SECRET=your_secret_here
RABBITMQ_DEFAULT_USER=guest
RABBITMQ_DEFAULT_PASS=guest
```

---

## Useful URLs

| URL | Description |
|-----|-------------|
| http://localhost:5173 | Frontend (Docker or `npm run dev`) |
| http://localhost:3001/health | patient-service health |
| http://localhost:3002/health | appointment-service health |
| http://localhost:3003/health | billing-service health |
| http://localhost:3004/health | notification-service health |
| http://localhost:15672 | RabbitMQ management UI (guest / guest) |
