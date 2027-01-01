# SehatFHIR Web — React + Vite SPA, served by nginx
# Build context: repo root (Coolify base directory /, Dockerfile /apps/web/Dockerfile)
FROM oven/bun:1.4-alpine AS build
WORKDIR /app
COPY package.json bun.lock ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/fhir/package.json packages/fhir/package.json
COPY packages/scribe/package.json packages/scribe/package.json
COPY db/package.json db/package.json
RUN bun install --frozen-lockfile
COPY tsconfig.base.json ./
COPY apps/web ./apps/web
ARG VITE_API_URL=https://api-sehatfhir.abyte.my.id
ENV VITE_API_URL=$VITE_API_URL
RUN bun run --filter @sehatfhir/web build

FROM nginxinc/nginx-unprivileged:1.27-alpine AS runtime
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/ || exit 1
