# The recipe for Shipboard's image. Docker runs it from top to bottom, and
# every step adds a layer.
FROM node:26-alpine
WORKDIR /app

# The Node image has no pnpm, so we install the version package.json asks for.
RUN npm install -g pnpm@12.16.1

# The packages first. Docker reuses this layer until one of these files
# changes, so most builds skip the install.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

# Then our code, and the build. The build writes the app's address into
# the sitemap and the social previews, so it needs it now:
#   docker build --build-arg BETTER_AUTH_URL=http://localhost:3000 ...
COPY . .
ARG BETTER_AUTH_URL
RUN pnpm build

# The standalone folder leaves out the files the browser downloads.
RUN cp -r .next/static .next/standalone/.next/static

EXPOSE 3000
CMD ["node", ".next/standalone/server.js"]
