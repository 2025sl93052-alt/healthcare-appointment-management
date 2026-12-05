#!/usr/bin/env bash
set -e

echo "Starting services..."
docker compose up --build -d

echo "Waiting for services to be ready..."
until curl -sf http://localhost:3001/health > /dev/null 2>&1; do
  printf "."
  sleep 2
done
echo " ready."

node scripts/seed.js
