# ---------------------------------------------------------------------------
# Base image: node:20-alpine
#   - "node:20" pins the Node.js 20 LTS major version for reproducible builds;
#     breaking changes from a future major release can never sneak in.
#   - "alpine" is a minimal Linux distribution (~5 MB base) that keeps the final
#     image under 200 MB, reducing both pull time and attack surface compared to
#     the full Debian-based node image (~350 MB).
#   - We use --omit=dev so development tools (nodemon, test runners, etc.) are
#     excluded; only the runtime dependencies ship in the container.
# ---------------------------------------------------------------------------
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY . .
EXPOSE 3004
CMD ["node", "server.js"]
