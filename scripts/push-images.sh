#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# Build and push all 5 service images to Docker Hub with a version tag.
# Usage:  ./scripts/push-images.sh <your-dockerhub-username>
# Prereq: run `docker login` first.
# ---------------------------------------------------------------------------
set -euo pipefail

USER="${1:?Usage: ./scripts/push-images.sh <dockerhub-username>}"
TAG="1.0.0"

for s in patient-service billing-service appointment-service notification-service frontend; do
  echo "==> Building $USER/$s:$TAG"
  docker build -t "$USER/$s:$TAG" "./$s"
  echo "==> Pushing $USER/$s:$TAG"
  docker push "$USER/$s:$TAG"
done

echo "All 5 images pushed to Docker Hub under '$USER'."
