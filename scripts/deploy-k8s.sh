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
# macOS sed needs the '' after -i
sed -i '' "s|__DOCKERHUB_USERNAME__|$USER|g" k8s/*.yaml

echo "==> Applying manifests"
kubectl apply -f k8s/

echo ""
echo "Done. Watch the pods come up with:"
echo "  kubectl get pods -n healthcare -w"
