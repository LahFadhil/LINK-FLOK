# syntax=docker/dockerfile:1

FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci

FROM node:22-bookworm-slim AS builder
# PostgreSQL sementara hanya dipakai saat build karena skrip build menjalankan migrasi.
RUN apt-get update \
  && apt-get install -y --no-install-recommends postgresql \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ARG SITE_URL=
ENV SITE_URL=$SITE_URL
ENV NODE_OPTIONS=--max-old-space-size=1024

RUN --mount=type=cache,target=/app/.next/cache \
  set -eux; \
  export PG_BIN="$(echo /usr/lib/postgresql/*/bin)"; \
  install -d -o postgres -g postgres /tmp/pgdata /tmp/pgrun; \
  su -s /bin/sh postgres -c "$PG_BIN/initdb -D /tmp/pgdata --no-locale -E UTF8 -A trust"; \
  su -s /bin/sh postgres -c "$PG_BIN/pg_ctl -D /tmp/pgdata -o '-k /tmp/pgrun -p 55432 -c listen_addresses=127.0.0.1' -w start"; \
  trap 'su -s /bin/sh postgres -c "$PG_BIN/pg_ctl -D /tmp/pgdata -m fast -w stop" || true' EXIT; \
  DATABASE_URL="postgresql://postgres@127.0.0.1:55432/postgres" \
  JWT_SECRET="build-only-jwt-secret-with-at-least-32-characters" \
  ADMIN_PASSWORD="build-only-admin-password" \
  npm run build; \
  test -f .next/standalone/server.js; \
  test -d .next/standalone/node_modules/pg

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
  NEXT_TELEMETRY_DISABLED=1 \
  PORT=5174 \
  HOSTNAME=0.0.0.0

RUN groupadd --gid 1001 nodejs \
  && useradd --uid 1001 --gid nodejs --no-create-home nextjs

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/backend/database ./backend/database
# bcryptjs ikut ter-bundle di server Next.js, jadi disalin khusus untuk skrip migrasi.
COPY --from=builder --chown=nextjs:nodejs /app/node_modules/bcryptjs ./node_modules/bcryptjs
COPY --chown=nextjs:nodejs docker-entrypoint.sh ./docker-entrypoint.sh

RUN chmod +x ./docker-entrypoint.sh && mkdir -p .next/cache && chown -R nextjs:nodejs .next node_modules

USER nextjs
EXPOSE 5174

ENTRYPOINT ["./docker-entrypoint.sh"]
