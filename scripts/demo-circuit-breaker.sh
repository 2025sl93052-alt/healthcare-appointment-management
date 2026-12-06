#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# Circuit Breaker Demo
#
# Shows 3 states of the circuit breaker:
#   CLOSED   → Billing UP,   invoices generated normally
#   OPEN     → Billing DOWN, bookings succeed with PENDING invoice (fallback)
#   HALF-OPEN→ Billing UP again, breaker tests recovery and closes
#
# Usage:  ./scripts/demo-circuit-breaker.sh
# ---------------------------------------------------------------------------
set -uo pipefail

NS="healthcare"
GATEWAY="http://localhost:30080"

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

extract() { echo "$1" | grep -o "\"$2\":[^,}]*" | grep -o '[^:]*$' | tr -d '" ' || true; }

echo -e "${CYAN}========================================${NC}"
echo -e "${CYAN}   Circuit Breaker Demo                 ${NC}"
echo -e "${CYAN}========================================${NC}"
echo -e "  Config: timeout=3s | threshold=50% | reset=10s | volume=3"

# ── Login ─────────────────────────────────────────────────────────────────────
echo -e "\n${YELLOW}[SETUP] Logging in...${NC}"
LOGIN=$(curl -s -X POST "$GATEWAY/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"rahul@email.com","password":"patient123"}')
TOKEN=$(extract "$LOGIN" "token")
PATIENT_ID=$(extract "$LOGIN" "id")

if [ -z "$TOKEN" ]; then
  echo -e "${RED}  Login failed. Is cluster running and seeded?${NC}"
  exit 1
fi
echo -e "${GREEN}  Logged in. patient_id=$PATIENT_ID${NC}"

book() {
  local label="$1"
  local date="$2"
  RESP=$(curl -s -X POST "$GATEWAY/appointments" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $TOKEN" \
    -d "{\"patient_id\":$PATIENT_ID,\"doctor\":\"Dr. Aisha Patel\",\"doctor_id\":1,\"appointment_date\":\"$date\",\"amount\":800,\"reason\":\"CB demo\"}")
  APPT_ID=$(extract "$RESP" "id")
  STATUS=$(extract "$RESP" "status")
  BILL_STATUS=$(echo "$RESP" | grep -o '"status":"[^"]*"' | tail -1 | cut -d'"' -f4 || true)

  if echo "$RESP" | grep -q "PENDING"; then
    echo -e "  ${label}: Appointment ${APPT_ID} → Billing: ${RED}PENDING (fallback)${NC}"
  elif [ -n "$APPT_ID" ]; then
    echo -e "  ${label}: Appointment ${APPT_ID} → Billing: ${GREEN}GENERATED ✓${NC}"
  else
    echo -e "  ${label}: ${RED}Failed — $(echo "$RESP" | grep -o '"message":"[^"]*"' | head -1)${NC}"
  fi
}

# ── PHASE 1: CLOSED — Billing UP ─────────────────────────────────────────────
echo -e "\n${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}[PHASE 1] BREAKER CLOSED — Billing is UP${NC}"
echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "  Booking 2 appointments — invoices should be GENERATED"

D1=$(date -v+8d  +%Y-%m-%d 2>/dev/null || date -d "+8 days"  +%Y-%m-%d)
D2=$(date -v+9d  +%Y-%m-%d 2>/dev/null || date -d "+9 days"  +%Y-%m-%d)
book "Booking 1" "$D1"
book "Booking 2" "$D2"

# ── PHASE 2: Take Billing DOWN → OPEN ────────────────────────────────────────
echo -e "\n${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${RED}[PHASE 2] BILLING DOWN → BREAKER OPENS${NC}"
echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
kubectl scale deployment billing-service --replicas=0 -n "$NS"

# Wait for pod to fully go away
echo -e "  Waiting for billing pod to terminate..."
while kubectl get pods -n "$NS" -l "app=billing-service" --no-headers 2>/dev/null | grep -q .; do
  sleep 2
done
echo -e "${RED}  Billing Service is DOWN${NC}"

echo -e "\n  Sending 4 bookings — breaker should OPEN after 3rd failure:"
D3=$(date -v+10d +%Y-%m-%d 2>/dev/null || date -d "+10 days" +%Y-%m-%d)
D4=$(date -v+11d +%Y-%m-%d 2>/dev/null || date -d "+11 days" +%Y-%m-%d)
D5=$(date -v+12d +%Y-%m-%d 2>/dev/null || date -d "+12 days" +%Y-%m-%d)
D6=$(date -v+13d +%Y-%m-%d 2>/dev/null || date -d "+13 days" +%Y-%m-%d)
book "Booking 3" "$D3"
book "Booking 4" "$D4"
book "Booking 5" "$D5"
book "Booking 6" "$D6"

echo -e "\n  ${YELLOW}Checking appointment-service logs for breaker state:${NC}"
kubectl logs -n "$NS" deployment/appointment-service --tail=15 2>/dev/null \
  | grep -E "CIRCUIT BREAKER|FALLBACK|OPEN|CLOSED|HALF" || true

# ── PHASE 3: Bring Billing back → HALF-OPEN → CLOSED ─────────────────────────
echo -e "\n${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${YELLOW}[PHASE 3] BILLING BACK UP → BREAKER RECOVERS${NC}"
echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
kubectl scale deployment billing-service --replicas=1 -n "$NS"

echo -e "  Waiting for billing service to be Ready..."
START=$(date +%s)
while true; do
  READY=$(kubectl get pods -n "$NS" -l "app=billing-service" \
    --no-headers 2>/dev/null | awk '$2=="1/1" && $3=="Running"' | wc -l | tr -d ' ')
  ELAPSED=$(( $(date +%s) - START ))
  printf "\r  [%3ds] Billing pods ready: %s/1   " "$ELAPSED" "$READY"
  [ "$READY" -ge 1 ] && echo "" && break
  sleep 2
done
echo -e "${GREEN}  Billing Service is UP${NC}"

echo -e "\n  Waiting 10s for breaker reset timeout (half-open)..."
sleep 11

echo -e "\n  Booking after recovery — breaker should go HALF-OPEN then CLOSED:"
D7=$(date -v+14d +%Y-%m-%d 2>/dev/null || date -d "+14 days" +%Y-%m-%d)
book "Booking 7" "$D7"

echo -e "\n  ${YELLOW}Final logs — should show HALF-OPEN then CLOSED:${NC}"
kubectl logs -n "$NS" deployment/appointment-service --tail=20 2>/dev/null \
  | grep -E "CIRCUIT BREAKER|FALLBACK|OPEN|CLOSED|HALF" || true

echo -e "\n${CYAN}========================================${NC}"
echo -e "${CYAN}  Demo complete.                         ${NC}"
echo -e "${CYAN}  Circuit Breaker states shown:          ${NC}"
echo -e "  CLOSED   → Normal billing (invoice GENERATED)  "
echo -e "  OPEN     → Billing down  (invoice PENDING)     "
echo -e "  HALF-OPEN→ Testing recovery                    "
echo -e "  CLOSED   → Billing healthy again               "
echo -e "${CYAN}========================================${NC}"
