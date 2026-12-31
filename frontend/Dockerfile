# ── Stage 1: build ────────────────────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json index.html vite.config.ts ./
COPY src ./src/
RUN npm run build

# ── Stage 2: production Nginx ──────────────────────────────────────────────────
FROM nginx:1.27-alpine AS runner

# Remove the default Nginx config
RUN rm /etc/nginx/conf.d/default.conf

# Our custom config (uses $BACKEND_HOST resolved at runtime via envsubst)
COPY nginx.conf /etc/nginx/templates/default.conf.template

# Copy the Vite build output
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

# nginx:alpine's default CMD runs `nginx -g "daemon off;"` after envsubst
CMD ["/bin/sh", "-c", "envsubst '$BACKEND_HOST' < /etc/nginx/templates/default.conf.template > /etc/nginx/conf.d/default.conf && nginx -g 'daemon off;'"]
