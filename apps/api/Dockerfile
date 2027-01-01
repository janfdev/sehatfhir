# SehatFHIR API — Bun + Hono
# Build context: repo root (Coolify base directory /, Dockerfile /apps/api/Dockerfile)
FROM oven/bun:1.4-alpine AS deps
WORKDIR /app
COPY package.json bun.lock ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/fhir/package.json packages/fhir/package.json
COPY packages/scribe/package.json packages/scribe/package.json
COPY db/package.json db/package.json
RUN bun install --frozen-lockfile --production

FROM oven/bun:1.4-alpine AS runtime
# curl is required by Coolify's healthcheck (it does not fall back to wget)
RUN apk add --no-cache curl
ENV NODE_ENV=production
ENV PORT=3001
WORKDIR /app
# Bun workspaces install deps per-workspace (apps/api/node_modules/hono),
# so carry the whole deps tree, then overlay the source.
COPY --from=deps --chown=bun:bun /app ./
COPY --chown=bun:bun apps/api ./apps/api
COPY --chown=bun:bun packages ./packages
COPY --chown=bun:bun db ./db
COPY --chown=bun:bun tsconfig.base.json ./
USER bun
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/health" || exit 1
CMD ["bun", "apps/api/src/index.ts"]
