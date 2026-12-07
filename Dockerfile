FROM oven/bun:1.4.0 AS bun

FROM node:22-bookworm-slim AS base
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
WORKDIR /app

FROM base AS build
ENV HUSKY=0
COPY package.json bun.lock bunfig.toml ./
COPY backend/package.json backend/package.json
COPY frontend/package.json frontend/package.json
RUN bun install --frozen-lockfile --filter backend --filter monevo
COPY backend backend
WORKDIR /app/backend
ENV DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build
RUN bun x prisma generate && bun run build

FROM base AS runtime
ENV NODE_ENV=production
COPY package.json bun.lock bunfig.toml ./
COPY backend/package.json backend/package.json
COPY frontend/package.json frontend/package.json
COPY --from=build /app/node_modules /app/node_modules
COPY --from=build /app/backend/node_modules /app/backend/node_modules
COPY --from=build /app/backend/dist backend/dist
COPY --from=build /app/backend/generated backend/generated
COPY backend/prisma backend/prisma
COPY backend/prisma.config.ts backend/prisma.config.ts
COPY backend/nest-cli.json backend/nest-cli.json
WORKDIR /app/backend
COPY deploy/docker-entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh
EXPOSE 3000
ENTRYPOINT ["/entrypoint.sh"]
