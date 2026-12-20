# syntax=docker/dockerfile:1
FROM node:22-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app

FROM base AS deps
COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY scripts/patch-next.mjs ./scripts/
RUN npm ci

FROM base AS build
ENV NEXT_TELEMETRY_DISABLED=1 BUILD_STANDALONE=1 SKIP_ENV_VALIDATION=1
# These two end up in the security headers, which Next.js fixes at build time.
ARG MEDIA_HOSTS=""
ARG ANALYTICS_SRC=""
ENV MEDIA_HOSTS=$MEDIA_HOSTS ANALYTICS_SRC=$ANALYTICS_SRC
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# Runs migrations and the seed. Keeps the Prisma CLI out of the web image.
FROM base AS migrate
COPY --from=deps /app/node_modules ./node_modules
COPY package.json tsconfig.json ./
COPY prisma ./prisma
COPY lib ./lib
CMD ["npx", "prisma", "migrate", "deploy"]

FROM base AS runner
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN useradd --system --uid 1001 onyx && mkdir -p /app/storage && chown onyx /app/storage
COPY --from=build --chown=onyx /app/public ./public
COPY --from=build --chown=onyx /app/.next/standalone ./
COPY --from=build --chown=onyx /app/.next/static ./.next/static
USER onyx
EXPOSE 3000
CMD ["node", "server.js"]
