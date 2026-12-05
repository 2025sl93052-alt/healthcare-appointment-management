#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# Deploy the whole app to Kubernetes.
# Usage:  ./scripts/deploy-k8s.sh <your-dockerhub-username>
# This swaps the image-name placeholder for your real Docker Hub username,
# then applies every manifest.
# ---------------------------------------------------------------------------
set -euo pipefail

USER="${1:?Usage: ./scripts/deploy-k8s.sh <dockerhub-username>}"

echo "==> Setting image owner to '$USER' in k8s manifests"
# Use a temp file for sed to stay compatible with both macOS (BSD sed)
# and Linux (GNU sed), which handle the -i flag differently.
for f in k8s/*.yaml; do
  sed "s|__DOCKERHUB_USERNAME__|$USER|g" "$f" > "$f.tmp" && mv "$f.tmp" "$f"
done

echo "==> Applying manifests"
kubectl apply -f k8s/

echo ""
echo "Done. Watch the pods come up with:"
echo "  kubectl get pods -n healthcare -w"
