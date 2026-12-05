# ---------------------------------------------------------------------------
# Base image: node:20-alpine
#   - "node" gives us the Node.js runtime + npm pre-installed (no manual setup).
#   - "20" pins the LTS major version so builds are reproducible.
#   - "alpine" is a tiny Linux (~5 MB) -> small, fast images and less attack
#     surface than the full Debian-based node image.
# ---------------------------------------------------------------------------
FROM node:20-alpine

# All app files live under /app inside the container.
WORKDIR /app

# Copy ONLY package files first, then install. Docker caches this layer, so
# dependencies are re-installed only when package.json changes -- not on every
# code edit. This makes rebuilds much faster.
COPY package*.json ./
RUN npm install --omit=dev

# Now copy the rest of the source code.
COPY . .

# Create uploads directory for avatars
RUN mkdir -p uploads/avatars

# Document the port this service listens on.
EXPOSE 3001
# gRPC port
EXPOSE 50051

# The command that runs when the container starts.
CMD ["node", "server.js"]
