from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from pptx.util import Inches, Pt
import os

prs = Presentation()
prs.slide_width  = Inches(13.33)
prs.slide_height = Inches(7.5)

# ── Colors ────────────────────────────────────────────────────────────────────
DARK_BG   = RGBColor(0x0F, 0x17, 0x2A)   # deep navy
ACCENT    = RGBColor(0x00, 0xC2, 0xFF)   # cyan
ACCENT2   = RGBColor(0x7C, 0x3A, 0xED)   # purple
WHITE     = RGBColor(0xFF, 0xFF, 0xFF)
LIGHT     = RGBColor(0xCB, 0xD5, 0xE1)
GREEN     = RGBColor(0x22, 0xC5, 0x5E)
YELLOW    = RGBColor(0xFB, 0xBF, 0x24)
RED       = RGBColor(0xEF, 0x44, 0x44)
CARD_BG   = RGBColor(0x1E, 0x2A, 0x45)

blank = prs.slide_layouts[6]  # completely blank

# ── Helpers ───────────────────────────────────────────────────────────────────
def bg(slide, color=DARK_BG):
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = color

def box(slide, l, t, w, h, color, alpha=None):
    shape = slide.shapes.add_shape(1, Inches(l), Inches(t), Inches(w), Inches(h))
    shape.fill.solid()
    shape.fill.fore_color.rgb = color
    shape.line.fill.background()
    return shape

def txt(slide, text, l, t, w, h, size=20, bold=False, color=WHITE,
        align=PP_ALIGN.LEFT, wrap=True):
    tb = slide.shapes.add_textbox(Inches(l), Inches(t), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = wrap
    p  = tf.paragraphs[0]
    p.alignment = align
    run = p.add_run()
    run.text = text
    run.font.size  = Pt(size)
    run.font.bold  = bold
    run.font.color.rgb = color
    return tb

def accent_bar(slide, t=0.55, h=0.07):
    bar = slide.shapes.add_shape(1, Inches(0), Inches(t), Inches(13.33), Inches(h))
    fill = bar.fill
    fill.gradient()
    fill.gradient_stops[0].color.rgb = ACCENT
    fill.gradient_stops[1].color.rgb = ACCENT2
    bar.line.fill.background()

def card(slide, l, t, w, h):
    c = box(slide, l, t, w, h, CARD_BG)
    border = slide.shapes.add_shape(1, Inches(l), Inches(t), Inches(0.04), Inches(h))
    border.fill.solid(); border.fill.fore_color.rgb = ACCENT; border.line.fill.background()
    return c

# ══════════════════════════════════════════════════════════════════════════════
# SLIDE 1 — Title
# ══════════════════════════════════════════════════════════════════════════════
s = prs.slides.add_slide(blank)
bg(s)
box(s, 0, 0, 13.33, 7.5, RGBColor(0x07, 0x0F, 0x1E))

# gradient left accent strip
strip = s.shapes.add_shape(1, Inches(0), Inches(0), Inches(0.5), Inches(7.5))
strip.fill.gradient()
strip.fill.gradient_stops[0].color.rgb = ACCENT
strip.fill.gradient_stops[1].color.rgb = ACCENT2
strip.line.fill.background()

txt(s, "🏥  Clinic Appointment System",  0.8, 1.6, 11, 1.2, size=36, bold=True, color=WHITE)
txt(s, "A Healthcare Microservices Platform",  0.8, 2.85, 10, 0.6, size=20, color=LIGHT)
accent_bar(s, t=3.6, h=0.05)
txt(s, "BITS Pilani WILP  |  Scalable Services  |  Assignment-2",
    0.8, 3.8, 11, 0.5, size=14, color=LIGHT)
txt(s, "Student: 2025SL93069   |   Domain: Healthcare   |   Stack: Node · PostgreSQL · RabbitMQ · K8s",
    0.8, 4.3, 11, 0.5, size=13, color=RGBColor(0x94, 0xA3, 0xB8))

# ══════════════════════════════════════════════════════════════════════════════
# SLIDE 2 — Problem & Objective
# ══════════════════════════════════════════════════════════════════════════════
s = prs.slides.add_slide(blank)
bg(s)
accent_bar(s, t=0, h=0.5)
txt(s, "Problem & Objective", 0.5, 0.1, 12, 0.5, size=22, bold=True, color=DARK_BG)
txt(s, "SLIDE 2 of 10", 11.5, 0.12, 2, 0.3, size=11, color=DARK_BG, align=PP_ALIGN.RIGHT)

items = [
    ("❌  Problem",  RED,
     "Traditional monolithic clinic systems are tightly coupled — one failure brings down everything. Scaling is costly and deployments are risky."),
    ("✅  Objective", GREEN,
     "Build a loosely-coupled microservices system where each service is independently deployable, scalable, and fault-tolerant."),
    ("🎯  Core Principle", ACCENT,
     "Loose Coupling + Independent Deployability — services communicate over well-defined interfaces, share no database, fail independently."),
]
for i, (title, color, body) in enumerate(items):
    card(s, 0.4, 0.75 + i*2.1, 12.5, 1.9)
    txt(s, title, 0.65, 0.78 + i*2.1, 10, 0.4, size=14, bold=True, color=color)
    txt(s, body,  0.65, 1.2  + i*2.1, 12, 1.3, size=13, color=LIGHT)

# ══════════════════════════════════════════════════════════════════════════════
# SLIDE 3 — Architecture Overview
# ══════════════════════════════════════════════════════════════════════════════
s = prs.slides.add_slide(blank)
bg(s)
accent_bar(s, t=0, h=0.5)
txt(s, "Architecture Overview", 0.5, 0.1, 12, 0.5, size=22, bold=True, color=DARK_BG)
txt(s, "SLIDE 3 of 10", 11.5, 0.12, 2, 0.3, size=11, color=DARK_BG, align=PP_ALIGN.RIGHT)

# Central node
box(s, 5.4, 2.8, 2.5, 1.0, ACCENT2)
txt(s, "Appointment Service\n(Orchestrator)", 5.4, 2.8, 2.5, 1.0, size=11, bold=True, color=WHITE, align=PP_ALIGN.CENTER)

services = [
    ("Patient Service\n:3001 + :50051", 0.5, 2.9, ACCENT),
    ("Billing Service\n:3003", 5.4, 0.8, GREEN),
    ("Notification Service\n:3004", 10.3, 2.9, YELLOW),
    ("API Gateway\n(Nginx :30080)", 5.4, 5.5, LIGHT),
]
for label, l, t, color in services:
    box(s, l, t, 2.5, 1.0, CARD_BG)
    b = s.shapes[-1]; b.line.color.rgb = color; b.line.width = Pt(1.5)
    txt(s, label, l, t, 2.5, 1.0, size=11, bold=True, color=color, align=PP_ALIGN.CENTER)

arrows = [
    (3.0, 3.3, "gRPC", ACCENT),
    (6.65, 1.8, "REST+CB", GREEN),
    (8.9, 3.3, "RabbitMQ", YELLOW),
    (6.65, 4.8, "HTTP", LIGHT),
]
for l, t, label, color in arrows:
    txt(s, label, l, t, 1.5, 0.35, size=10, bold=True, color=color, align=PP_ALIGN.CENTER)

txt(s, "Each service has its own PostgreSQL database — no shared state", 0.5, 6.9, 12, 0.4, size=12, color=RGBColor(0x94,0xA3,0xB8), align=PP_ALIGN.CENTER)

# ══════════════════════════════════════════════════════════════════════════════
# SLIDE 4 — 4 Microservices
# ══════════════════════════════════════════════════════════════════════════════
s = prs.slides.add_slide(blank)
bg(s)
accent_bar(s, t=0, h=0.5)
txt(s, "The 4 Microservices", 0.5, 0.1, 12, 0.5, size=22, bold=True, color=DARK_BG)
txt(s, "SLIDE 4 of 10", 11.5, 0.12, 2, 0.3, size=11, color=DARK_BG, align=PP_ALIGN.RIGHT)

services_detail = [
    ("Patient Service", ":3001  |  gRPC :50051", ACCENT,
     "• User registration & login (JWT)\n• Patient & doctor profiles\n• Availability slots\n• gRPC server for fast patient lookups"),
    ("Appointment Service", ":3002  (Orchestrator)", ACCENT2,
     "• Books appointments\n• Calls Patient via gRPC\n• Calls Billing via Circuit Breaker\n• Publishes event to RabbitMQ"),
    ("Billing Service", ":3003", GREEN,
     "• Creates invoices on booking\n• Target of circuit breaker demo\n• Returns invoice with amount & status"),
    ("Notification Service", ":3004  (Queue Consumer)", YELLOW,
     "• Consumes RabbitMQ events\n• Stores confirmation messages in DB\n• Runs independently — async"),
]
positions = [(0.3, 0.65), (6.85, 0.65), (0.3, 3.9), (6.85, 3.9)]
for (label, sub, color, body), (l, t) in zip(services_detail, positions):
    card(s, l, t, 6.2, 3.0)
    txt(s, label, l+0.3, t+0.15, 5.5, 0.45, size=15, bold=True, color=color)
    txt(s, sub,   l+0.3, t+0.6,  5.5, 0.35, size=11, color=RGBColor(0x94,0xA3,0xB8))
    txt(s, body,  l+0.3, t+1.0,  5.7, 1.8,  size=12, color=LIGHT)

# ══════════════════════════════════════════════════════════════════════════════
# SLIDE 5 — 3 Communication Styles
# ══════════════════════════════════════════════════════════════════════════════
s = prs.slides.add_slide(blank)
bg(s)
accent_bar(s, t=0, h=0.5)
txt(s, "3 Communication Styles", 0.5, 0.1, 12, 0.5, size=22, bold=True, color=DARK_BG)
txt(s, "SLIDE 5 of 10", 11.5, 0.12, 2, 0.3, size=11, color=DARK_BG, align=PP_ALIGN.RIGHT)

comms = [
    ("1.  gRPC", ACCENT,
     "Appointment  →  Patient Service",
     "Strongly-typed binary RPC over HTTP/2.\nFaster than REST for internal service calls.\n.proto contract defines the interface.\nSynchronous — blocks until patient is confirmed."),
    ("2.  REST + Circuit Breaker", GREEN,
     "Appointment  →  Billing Service",
     "Standard HTTP/JSON call wrapped in opossum circuit breaker.\nOpens at 50% failure rate → returns fallback instantly.\nHalf-open after 10s to test recovery.\nAppointment still saves even if Billing is down."),
    ("3.  RabbitMQ (Async)", YELLOW,
     "Appointment  →  Notification Service",
     "Fire-and-forget message publish.\nMessage persists on disk (durable queue).\nNotification service processes independently.\nNo message lost even if consumer is down."),
]
for i, (title, color, sub, body) in enumerate(comms):
    card(s, 0.3, 0.65 + i*2.2, 12.7, 2.0)
    txt(s, title, 0.6, 0.68 + i*2.2, 4,   0.45, size=15, bold=True, color=color)
    txt(s, sub,   0.6, 1.1  + i*2.2, 5,   0.35, size=11, color=RGBColor(0x94,0xA3,0xB8))
    txt(s, body,  5.5, 0.68 + i*2.2, 7.8, 1.8,  size=12, color=LIGHT)

# ══════════════════════════════════════════════════════════════════════════════
# SLIDE 6 — Circuit Breaker
# ══════════════════════════════════════════════════════════════════════════════
s = prs.slides.add_slide(blank)
bg(s)
accent_bar(s, t=0, h=0.5)
txt(s, "Circuit Breaker — Failure Demo", 0.5, 0.1, 12, 0.5, size=22, bold=True, color=DARK_BG)
txt(s, "SLIDE 6 of 10", 11.5, 0.12, 2, 0.3, size=11, color=DARK_BG, align=PP_ALIGN.RIGHT)

states = [
    ("CLOSED", GREEN,  "Normal operation.\nAll calls go to Billing.\nSuccess responses returned."),
    ("OPEN",   RED,    "50%+ calls failed.\nBilling bypassed instantly.\nFallback: invoice PENDING."),
    ("HALF-OPEN", YELLOW, "After 10s cool-down.\nOne test call sent.\nClose if OK, re-open if fail."),
]
for i, (state, color, desc) in enumerate(states):
    box(s, 0.5 + i*4.3, 0.75, 3.8, 1.2, CARD_BG)
    txt(s, state, 0.5 + i*4.3, 0.75, 3.8, 0.55, size=18, bold=True, color=color, align=PP_ALIGN.CENTER)
    txt(s, desc, 0.5 + i*4.3, 1.3, 3.8, 1.0, size=11, color=LIGHT, align=PP_ALIGN.CENTER)
    if i < 2:
        txt(s, "→", 4.1 + i*4.3, 1.1, 0.5, 0.5, size=20, bold=True, color=LIGHT, align=PP_ALIGN.CENTER)

txt(s, "Configuration", 0.5, 2.3, 4, 0.4, size=14, bold=True, color=ACCENT)
config_lines = [
    "Timeout:          3 seconds per call",
    "Error Threshold:  50% failures to open",
    "Reset Timeout:    10 seconds (half-open)",
    "Volume Threshold: 3 requests minimum",
]
for i, line in enumerate(config_lines):
    card(s, 0.5, 2.75 + i*0.75, 5.8, 0.65)
    txt(s, line, 0.8, 2.78 + i*0.75, 5.5, 0.55, size=12, color=LIGHT)

txt(s, "Demo Result", 7.0, 2.3, 5, 0.4, size=14, bold=True, color=GREEN)
demo_lines = [
    "1.  Kill billing-service pod",
    "2.  Send 3+ booking requests",
    "3.  Breaker opens → OPEN state logged",
    "4.  Bookings succeed with PENDING invoice",
    "5.  Restart billing → breaker closes",
]
for i, line in enumerate(demo_lines):
    txt(s, line, 7.0, 2.75 + i*0.75, 6, 0.6, size=12, color=LIGHT)

# ══════════════════════════════════════════════════════════════════════════════
# SLIDE 7 — RabbitMQ Demo
# ══════════════════════════════════════════════════════════════════════════════
s = prs.slides.add_slide(blank)
bg(s)
accent_bar(s, t=0, h=0.5)
txt(s, "RabbitMQ — Message Queue Demo", 0.5, 0.1, 12, 0.5, size=22, bold=True, color=DARK_BG)
txt(s, "SLIDE 7 of 10", 11.5, 0.12, 2, 0.3, size=11, color=DARK_BG, align=PP_ALIGN.RIGHT)

steps = [
    ("STEP 1", ACCENT,  "Scale Notification Service to 0\n→ Consumer is DOWN"),
    ("STEP 2", ACCENT,  "Book an appointment\n→ Appointment saved ✓"),
    ("STEP 3", YELLOW,  "Message published to queue\n→ Waits in RabbitMQ"),
    ("STEP 4", YELLOW,  "Service still responds to client\n→ No block, no error"),
    ("STEP 5", GREEN,   "Scale Notification back to 1\n→ Consumer reconnects"),
    ("STEP 6", GREEN,   "Queue consumed, notification in DB\n→ Zero message loss"),
]
for i, (label, color, desc) in enumerate(steps):
    col = i % 3
    row = i // 3
    l = 0.4 + col * 4.3
    t = 0.75 + row * 2.8
    card(s, l, t, 3.9, 2.5)
    txt(s, label, l+0.25, t+0.15, 3.5, 0.4, size=12, bold=True, color=color)
    txt(s, desc,  l+0.25, t+0.65, 3.5, 1.6, size=12, color=LIGHT)

txt(s, "\"Dear Rahul Sharma, your appointment with Dr. Aisha Patel on 2026-12-13 is confirmed.\"",
    0.5, 6.9, 12.3, 0.45, size=11, color=GREEN, align=PP_ALIGN.CENTER)

# ══════════════════════════════════════════════════════════════════════════════
# SLIDE 8 — Self-Healing (Kubernetes)
# ══════════════════════════════════════════════════════════════════════════════
s = prs.slides.add_slide(blank)
bg(s)
accent_bar(s, t=0, h=0.5)
txt(s, "Self-Healing — Kubernetes Demo", 0.5, 0.1, 12, 0.5, size=22, bold=True, color=DARK_BG)
txt(s, "SLIDE 8 of 10", 11.5, 0.12, 2, 0.3, size=11, color=DARK_BG, align=PP_ALIGN.RIGHT)

mechanisms = [
    ("Liveness Probe", RED,
     "Hits /health every 15s\nIf no response → pod restarted automatically\nChecks DB + RabbitMQ connection"),
    ("Readiness Probe", YELLOW,
     "Hits /health every 10s\nPod excluded from traffic until healthy\nPrevents routing to unready pods"),
    ("ReplicaSet (replicas: 2)", GREEN,
     "Appointment Service has 2 pods\nOne pod deleted → other handles traffic\nNew pod started automatically"),
]
for i, (title, color, body) in enumerate(mechanisms):
    card(s, 0.4, 0.7 + i*2.1, 12.5, 1.9)
    txt(s, title, 0.65, 0.73 + i*2.1, 4,   0.4, size=14, bold=True, color=color)
    txt(s, body,  0.65, 1.15 + i*2.1, 12,  1.4, size=12, color=LIGHT)

txt(s, "Demo Result:  Pod deleted  →  Traffic routed to surviving pod  →  New pod Ready in 13s  →  Service never went down",
    0.5, 7.0, 12.3, 0.4, size=12, color=GREEN, align=PP_ALIGN.CENTER)

# ══════════════════════════════════════════════════════════════════════════════
# SLIDE 9 — Docker + Kubernetes Setup
# ══════════════════════════════════════════════════════════════════════════════
s = prs.slides.add_slide(blank)
bg(s)
accent_bar(s, t=0, h=0.5)
txt(s, "Docker & Kubernetes Setup", 0.5, 0.1, 12, 0.5, size=22, bold=True, color=DARK_BG)
txt(s, "SLIDE 9 of 10", 11.5, 0.12, 2, 0.3, size=11, color=DARK_BG, align=PP_ALIGN.RIGHT)

txt(s, "Docker Images  (DockerHub: 2025sl93069)", 0.5, 0.65, 8, 0.4, size=14, bold=True, color=ACCENT)
images = [
    ("patient-service:1.0.0",      "249 MB", "Node 20 + Express + gRPC"),
    ("appointment-service:1.0.0",  "253 MB", "Node 20 + Express + opossum + amqplib"),
    ("billing-service:1.0.0",      "206 MB", "Node 20 + Express"),
    ("notification-service:1.0.0", "208 MB", "Node 20 + Express + amqplib"),
    ("gateway:1.0.0",              "102 MB", "Nginx reverse proxy"),
]
for i, (name, size, note) in enumerate(images):
    card(s, 0.5, 1.1 + i*0.75, 12.3, 0.65)
    txt(s, f"2025sl93069/{name}", 0.75, 1.13 + i*0.75, 5,   0.5, size=12, bold=True, color=ACCENT)
    txt(s, size,                  5.9,  1.13 + i*0.75, 1.5, 0.5, size=12, color=YELLOW, align=PP_ALIGN.CENTER)
    txt(s, note,                  7.5,  1.13 + i*0.75, 5.5, 0.5, size=11, color=LIGHT)

txt(s, "Kubernetes Resources", 0.5, 5.0, 8, 0.4, size=14, bold=True, color=ACCENT)
k8s = [
    "Namespace: healthcare     |   11 pods total, all 1/1 Running",
    "Deployments: 1 per service + 1 per DB + RabbitMQ + Gateway",
    "Services: NodePort for external access, ClusterIP for internal",
    "ConfigMap: service URLs, CB settings    |   Secret: DB credentials, JWT key",
]
for i, line in enumerate(k8s):
    txt(s, line, 0.5, 5.45 + i*0.45, 12.3, 0.4, size=11, color=LIGHT)

# ══════════════════════════════════════════════════════════════════════════════
# SLIDE 10 — Summary
# ══════════════════════════════════════════════════════════════════════════════
s = prs.slides.add_slide(blank)
bg(s)
box(s, 0, 0, 13.33, 7.5, RGBColor(0x07, 0x0F, 0x1E))
strip = s.shapes.add_shape(1, Inches(0), Inches(0), Inches(0.5), Inches(7.5))
strip.fill.gradient()
strip.fill.gradient_stops[0].color.rgb = ACCENT
strip.fill.gradient_stops[1].color.rgb = ACCENT2
strip.line.fill.background()

txt(s, "Summary", 0.8, 0.4, 11, 0.7, size=30, bold=True, color=WHITE)
accent_bar(s, t=1.2, h=0.05)

checkpoints = [
    ("✓  4 Microservices",        "Patient · Appointment · Billing · Notification — each with isolated PostgreSQL DB"),
    ("✓  3 Communication Styles", "gRPC (typed RPC)  ·  REST + Circuit Breaker  ·  RabbitMQ (async events)"),
    ("✓  2 Architecture Components", "Circuit Breaker (opossum)  ·  Message Queue (RabbitMQ)"),
    ("✓  Self-Healing",           "Liveness & Readiness probes + ReplicaSet — recovered in 13s"),
    ("✓  Docker + Kubernetes",    "5 images on DockerHub · 11 pods running · namespace healthcare"),
    ("✓  Core Principle",         "Loose coupling — services fail independently, deploy independently"),
]
for i, (title, detail) in enumerate(checkpoints):
    txt(s, title,  0.8, 1.45 + i*0.95, 5,   0.5, size=13, bold=True, color=ACCENT)
    txt(s, detail, 5.8, 1.45 + i*0.95, 7.3, 0.5, size=12, color=LIGHT)

txt(s, "BITS Pilani WILP  ·  2025SL93069  ·  Scalable Services Assignment-2",
    0.8, 7.1, 11, 0.35, size=11, color=RGBColor(0x64,0x74,0x8B), align=PP_ALIGN.CENTER)

# ── Save ──────────────────────────────────────────────────────────────────────
out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                   "Healthcare_Microservices_Presentation.pptx")
prs.save(out)
print(f"Saved: {out}")
