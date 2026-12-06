#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# Self-Healing Demo
# Shows that Kubernetes automatically restarts a crashed pod.
#
# Usage:  ./scripts/demo-self-healing.sh
# ---------------------------------------------------------------------------
set -euo pipefail

NS="healthcare"
APP="appointment-service"
GATEWAY_URL="http://localhost:30080"

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

echo -e "${CYAN}========================================${NC}"
echo -e "${CYAN}   Self-Healing Demo — Kubernetes       ${NC}"
echo -e "${CYAN}========================================${NC}"

# ── Step 1: Show current pods ────────────────────────────────────────────────
echo -e "\n${YELLOW}[STEP 1] Current pods before the kill:${NC}"
kubectl get pods -n "$NS" -l "app=$APP" -o wide

# ── Step 2: Confirm service is healthy ───────────────────────────────────────
echo -e "\n${YELLOW}[STEP 2] Checking /health before the kill...${NC}"
if curl -s --max-time 3 "$GATEWAY_URL/health" | grep -q "UP"; then
  echo -e "${GREEN}  Service is UP${NC}"
else
  echo -e "${RED}  Warning: /health did not return UP. Is the cluster running?${NC}"
fi

# ── Step 3: Kill one pod ─────────────────────────────────────────────────────
POD=$(kubectl get pods -n "$NS" -l "app=$APP" \
  --field-selector=status.phase=Running \
  -o jsonpath='{.items[0].metadata.name}')

echo -e "\n${YELLOW}[STEP 3] Force-deleting pod: ${RED}$POD${NC}"
kubectl delete pod "$POD" -n "$NS" --grace-period=0 --force 2>/dev/null || true
echo -e "${RED}  Pod deleted!${NC}"

# ── Step 4: Immediately hit the service — other pod should still respond ─────
echo -e "\n${YELLOW}[STEP 4] Hitting /health right after kill (other pod handles traffic)...${NC}"
sleep 1
if curl -s --max-time 3 "$GATEWAY_URL/health" | grep -q "UP"; then
  echo -e "${GREEN}  Service still UP — traffic routed to surviving pod${NC}"
else
  echo -e "${YELLOW}  No response yet (expected briefly if only 1 replica)${NC}"
fi

# ── Step 5: Watch Kubernetes bring the pod back ───────────────────────────────
echo -e "\n${YELLOW}[STEP 5] Watching Kubernetes restart the pod automatically...${NC}"
echo -e "  (Ctrl+C to stop watching once you see 2 Running pods)\n"

START=$(date +%s)
while true; do
  # Count pods that are truly Ready (containers_ready/total = e.g. "1/1")
  READY=$(kubectl get pods -n "$NS" -l "app=$APP" \
    --no-headers 2>/dev/null | awk '$2=="1/1" && $3=="Running"' | wc -l | tr -d ' ')
  TOTAL=$(kubectl get pods -n "$NS" -l "app=$APP" \
    --no-headers 2>/dev/null | wc -l | tr -d ' ')
  ELAPSED=$(( $(date +%s) - START ))

  printf "\r  [%3ds] Pods Ready: ${GREEN}%s${NC} / Total: %s   " "$ELAPSED" "$READY" "$TOTAL"

  if [ "$READY" -ge 2 ]; then
    echo ""
    echo -e "\n${GREEN}  Both pods are Ready (1/1)! Healed in ${ELAPSED}s${NC}"
    break
  fi
  sleep 2
done

# ── Step 6: Final state ───────────────────────────────────────────────────────
echo -e "\n${YELLOW}[STEP 6] Final pod state:${NC}"
kubectl get pods -n "$NS" -l "app=$APP" -o wide

echo -e "\n${YELLOW}[STEP 7] Final /health check:${NC}"
if curl -s --max-time 3 "$GATEWAY_URL/health" | grep -q "UP"; then
  echo -e "${GREEN}  Service is UP — self-healing complete!${NC}"
else
  echo -e "${RED}  Service still not responding${NC}"
fi

echo -e "\n${CYAN}========================================${NC}"
echo -e "${CYAN}  Demo complete.                         ${NC}"
echo -e "${CYAN}  What Kubernetes did automatically:     ${NC}"
echo -e "  1. Detected pod was gone (ReplicaSet)   "
echo -e "  2. Scheduled a new pod immediately      "
echo -e "  3. Waited for readinessProbe to pass    "
echo -e "  4. Added new pod back to load balancer  "
echo -e "${CYAN}========================================${NC}"
