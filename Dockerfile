# =====================================================
# CONTIGO 24/7 — Frontend Dockerfile (multi-stage, pnpm)
# =====================================================

FROM node:22-alpine AS base
RUN apk add --no-cache dumb-init \
    && npm install -g pnpm@11
WORKDIR /app
# pnpm-lock.yaml is optional here so the development target works before the first lockfile exists
COPY package.json pnpm-lock.yaml* pnpm-workspace.yaml .npmrc ./

FROM base AS development
ENV NODE_ENV=development
RUN pnpm install
COPY . .
EXPOSE 3000
CMD ["dumb-init", "pnpm", "run", "dev"]

# Builder (strict: requires pnpm-lock.yaml)
FROM base AS builder
RUN pnpm install --frozen-lockfile
COPY . .
# Baked into the build (rewrites + Content-Security-Policy are evaluated at build time)
ARG BACKEND_INTERNAL_URL=http://backend:4000
ARG S3_PUBLIC_ORIGIN=
ENV BACKEND_INTERNAL_URL=$BACKEND_INTERNAL_URL \
    S3_PUBLIC_ORIGIN=$S3_PUBLIC_ORIGIN \
    NEXT_TELEMETRY_DISABLED=1
RUN pnpm run build

FROM node:22-alpine AS production
RUN apk add --no-cache dumb-init
WORKDIR /app

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 --ingroup nodejs nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
EXPOSE 3000

# /healthz answers 200 without touching the API or redirecting
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "require('http').get('http://127.0.0.1:3000/healthz',r=>process.exit(r.statusCode<400?0:1)).on('error',()=>process.exit(1))"

CMD ["dumb-init", "node", "server.js"]
