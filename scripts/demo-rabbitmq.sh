#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# RabbitMQ Message Queue Demo
#
# Shows that messages are NOT lost when Notification Service is down.
# Flow:
#   1. Scale Notification Service to 0  (simulates it being down)
#   2. Book an appointment              (message goes into queue)
#   3. Show message is waiting in queue (RabbitMQ management API)
#   4. Scale Notification Service back  (service recovers)
#   5. Show message was consumed + notification created
#
# Usage:  ./scripts/demo-rabbitmq.sh
# ---------------------------------------------------------------------------
set -uo pipefail

NS="healthcare"
GATEWAY="http://localhost:30080"
RABBITMQ_API="http://guest:guest@localhost:31672/api"
QUEUE_NAME="appointment_events"

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

extract() { echo "$1" | grep -o "\"$2\":[^,}]*" | grep -o '[^:]*$' | tr -d '"' || true; }

echo -e "${CYAN}========================================${NC}"
echo -e "${CYAN}   RabbitMQ Message Queue Demo          ${NC}"
echo -e "${CYAN}========================================${NC}"

# ── Step 1: Login ─────────────────────────────────────────────────────────────
echo -e "\n${YELLOW}[STEP 1] Logging in to get JWT token...${NC}"
LOGIN=$(curl -s -X POST "$GATEWAY/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"rahul@email.com","password":"patient123"}')

TOKEN=$(extract "$LOGIN" "token")

if [ -z "$TOKEN" ]; then
  echo -e "${RED}  Login failed. Make sure the cluster is running and seeded.${NC}"
  echo -e "  Run: PATIENT_URL=http://localhost:30001 APPOINTMENT_URL=http://localhost:30002 node scripts/seed.js"
  echo -e "  Response: $LOGIN"
  exit 1
fi

PATIENT_ID=$(extract "$LOGIN" "id")
echo -e "${GREEN}  Logged in. user id: $PATIENT_ID${NC}"

# ── Step 2: Queue depth before ───────────────────────────────────────────────
echo -e "\n${YELLOW}[STEP 2] Queue depth BEFORE (should be 0):${NC}"
QUEUE_INFO=$(curl -s "$RABBITMQ_API/queues/%2F/$QUEUE_NAME" 2>/dev/null || echo '{}')
MSGS_BEFORE=$(extract "$QUEUE_INFO" "messages")
echo -e "  Messages in queue: ${GREEN}${MSGS_BEFORE:-0}${NC}"

# ── Step 3: Scale Notification Service DOWN ───────────────────────────────────
echo -e "\n${YELLOW}[STEP 3] Scaling Notification Service DOWN to 0 (simulating crash)...${NC}"
kubectl scale deployment notification-service --replicas=0 -n "$NS"

# Wait until pod is fully gone — otherwise it may consume the message before dying
echo -e "  Waiting for pod to fully terminate..."
START=$(date +%s)
while true; do
  REMAINING=$(kubectl get pods -n "$NS" -l "app=notification-service" --no-headers 2>/dev/null | wc -l | tr -d ' ')
  ELAPSED=$(( $(date +%s) - START ))
  printf "\r  [%3ds] Pods still running: %s   " "$ELAPSED" "$REMAINING"
  if [ "$REMAINING" -eq 0 ]; then
    echo ""
    break
  fi
  sleep 2
done
echo -e "${RED}  Notification Service is DOWN (pod fully terminated)${NC}"

# ── Step 4: Book an appointment ───────────────────────────────────────────────
echo -e "\n${YELLOW}[STEP 4] Booking an appointment while Notification Service is DOWN...${NC}"
APPT_DATE=$(date -v+7d +%Y-%m-%d 2>/dev/null || date -d "+7 days" +%Y-%m-%d)

BOOKING=$(curl -s -X POST "$GATEWAY/appointments" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d "{
    \"patient_id\": $PATIENT_ID,
    \"doctor\": \"Dr. Aisha Patel\",
    \"doctor_id\": 1,
    \"appointment_date\": \"$APPT_DATE\",
    \"amount\": 800,
    \"reason\": \"RabbitMQ queue demo\"
  }")

APPT_ID=$(extract "$BOOKING" "id")

if [ -n "$APPT_ID" ]; then
  echo -e "${GREEN}  Appointment booked! ID: $APPT_ID, Date: $APPT_DATE${NC}"
else
  echo -e "${RED}  Booking response: $BOOKING${NC}"
fi

# ── Step 5: Show message waiting in queue ─────────────────────────────────────
echo -e "\n${YELLOW}[STEP 5] Checking queue — message should be waiting...${NC}"
sleep 2
QUEUE_INFO=$(curl -s "$RABBITMQ_API/queues/%2F/$QUEUE_NAME" 2>/dev/null || echo '{}')
MSGS_QUEUED=$(extract "$QUEUE_INFO" "messages")
echo -e "  Messages waiting in queue: ${RED}${MSGS_QUEUED:-unknown}${NC}"
echo -e "  (Notification Service is down — message safely stored in RabbitMQ)"
echo -e "\n  ${CYAN}RabbitMQ UI: http://localhost:31672  (guest / guest)${NC}"
echo -e "  ${CYAN}Queues -> appointment_events to see the message${NC}"

# ── Step 6: Scale Notification Service UP ─────────────────────────────────────
echo -e "\n${YELLOW}[STEP 6] Scaling Notification Service back UP...${NC}"
kubectl scale deployment notification-service --replicas=1 -n "$NS"

START=$(date +%s)
while true; do
  READY=$(kubectl get pods -n "$NS" -l "app=notification-service" \
    --no-headers 2>/dev/null | awk '$2=="1/1" && $3=="Running"' | wc -l | tr -d ' ')
  ELAPSED=$(( $(date +%s) - START ))
  printf "\r  [%3ds] Pods Ready: %s/1   " "$ELAPSED" "$READY"
  if [ "$READY" -ge 1 ]; then
    echo ""
    echo -e "${GREEN}  Notification Service is UP! (${ELAPSED}s)${NC}"
    break
  fi
  sleep 2
done

# ── Step 7: Queue should now be empty ─────────────────────────────────────────
echo -e "\n${YELLOW}[STEP 7] Checking queue after service recovered...${NC}"
sleep 5
QUEUE_INFO=$(curl -s "$RABBITMQ_API/queues/%2F/$QUEUE_NAME" 2>/dev/null || echo '{}')
MSGS_AFTER=$(extract "$QUEUE_INFO" "messages")
echo -e "  Messages still in queue: ${GREEN}${MSGS_AFTER:-0}${NC}"
if [ "${MSGS_AFTER:-1}" = "0" ]; then
  echo -e "${GREEN}  Queue is empty — message was consumed!${NC}"
else
  echo -e "${YELLOW}  Still processing. Check logs: kubectl logs -n $NS deployment/notification-service --tail=20${NC}"
fi

# ── Step 8: Verify notification in DB via admin token ─────────────────────────
echo -e "\n${YELLOW}[STEP 8] Checking notification was created (via admin)...${NC}"
sleep 2
ADMIN_LOGIN=$(curl -s -X POST "$GATEWAY/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@clinic.com","password":"admin123"}')
ADMIN_TOKEN=$(extract "$ADMIN_LOGIN" "token")

NOTIFICATIONS=$(curl -s "$GATEWAY/notifications" -H "Authorization: Bearer $ADMIN_TOKEN")
LATEST=$(echo "$NOTIFICATIONS" | grep -o '"message":"[^"]*"' | head -1 | cut -d'"' -f4 || true)

if [ -n "$LATEST" ]; then
  echo -e "${GREEN}  Notification created in DB:${NC}"
  echo -e "  \"$LATEST\""
else
  echo -e "${YELLOW}  Check logs: kubectl logs -n $NS deployment/notification-service --tail=20${NC}"
fi

echo -e "\n${CYAN}========================================${NC}"
echo -e "${CYAN}  Demo complete.                         ${NC}"
echo -e "${CYAN}  What RabbitMQ demonstrated:            ${NC}"
echo -e "  1. Message published to queue           "
echo -e "  2. Consumer was down — no message lost  "
echo -e "  3. Consumer recovered — processed msg   "
echo -e "  4. Notification created from queue event"
echo -e "${CYAN}========================================${NC}"
