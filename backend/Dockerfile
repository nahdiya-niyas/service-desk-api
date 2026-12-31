# ── Stage 1: build ────────────────────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# Install dependencies reproducibly from lockfile
COPY package.json package-lock.json ./
RUN npm ci

# Copy Prisma schema and generate the client (engines land in node_modules)
COPY prisma ./prisma/
RUN npx prisma generate

# Compile TypeScript
COPY tsconfig.json ./
COPY src ./src/
RUN npm run build

# Remove dev-only packages; keeps node_modules lean for the runtime stage
RUN npm prune --omit=dev

# ── Stage 2: production runtime ───────────────────────────────────────────────
FROM node:20-alpine AS runner

# openssl is required by Prisma to detect the engine variant at runtime.
# libssl3 is the correct package for Alpine 3.x (ships with node:20-alpine).
RUN apk add --no-cache openssl

# Create non-root user/group
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

WORKDIR /app

# Copy built artefacts from the builder stage
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist         ./dist
COPY --from=builder /app/prisma       ./prisma

# Copy the entrypoint script
COPY docker-entrypoint.sh ./docker-entrypoint.sh

# Give appuser ownership of everything *before* switching to that user.
# This covers the Prisma engine binaries inside node_modules/@prisma/engines
# and the @prisma/client generated output.
RUN chown -R appuser:appgroup /app \
    && chmod +x /app/docker-entrypoint.sh

USER appuser

EXPOSE 3000

ENTRYPOINT ["/app/docker-entrypoint.sh"]
