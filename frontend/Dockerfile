# ---------------------------------------------------------------------------
# Multi-stage build for the React + Vite frontend.
#
# Stage 1 — build (node:20-alpine)
#   node:20 gives us the full Node.js 20 LTS toolchain (npm, Vite, Tailwind CSS
#   compiler). The "alpine" variant keeps this stage at ~160 MB vs ~350 MB for
#   the full Debian-based image. We only need these build tools during
#   compilation; they are discarded and never shipped in the final image.
#
# Stage 2 — serve (nginx:stable-alpine)
#   nginx:stable-alpine (~10 MB) is a battle-tested static-file server.
#   Only the compiled /dist artefacts from Stage 1 are copied in — no
#   Node.js runtime, no source code, and no devDependencies reach production.
#   "stable" pins us to a well-tested nginx release rather than a moving tag.
# ---------------------------------------------------------------------------

# ---- Stage 1: build --------------------------------------------------------
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# ---- Stage 2: serve --------------------------------------------------------
FROM nginx:stable-alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
