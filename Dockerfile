# The recipe for Shipboard's image, in stages. Each FROM starts a fresh
# stage, and only the last stage becomes our image. The ones before it are
# a workshop: they build, and we take only the result.

# Node 26 on Alpine, with the version of pnpm package.json asks for.
FROM node:26-alpine AS base
RUN npm install -g pnpm@12.16.1
WORKDIR /app

# Stage 1: the packages. Docker reuses it until one of these files changes.
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

# Stage 2: the build. The build writes the app's address into the sitemap
# and the social previews, the storage's address into our Content Security
# Policy, and the Sentry DSN into our JavaScript, so it needs them now:
#   docker build --build-arg BETTER_AUTH_URL=http://localhost:3000 --build-arg S3_ENDPOINT=... .
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ARG BETTER_AUTH_URL
ARG S3_ENDPOINT
ARG NEXT_PUBLIC_SENTRY_DSN
RUN pnpm build

# Stage 3: our migrations, for deploy/compose.yaml to run before the app
# starts: every package from deps, and the db and drizzle folders.
FROM deps AS migrate
COPY db ./db
COPY drizzle ./drizzle
CMD ["node", "db/migrate.ts"]

# Stage 4: what runs. A fresh Node image, without pnpm, our packages or our
# source: only the standalone folder and the files for the browser. It's the
# last stage, so a plain docker build makes this image.
FROM node:26-alpine AS runner
WORKDIR /app
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static

# The server runs as node, a user the Node image brings, not as root.
USER node
EXPOSE 3000
CMD ["node", "server.js"]
