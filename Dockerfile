# The site in one small image, for any server that runs containers.
#   docker build --build-arg SITE_URL=https://example.com -t mi-pomodoro .
# With accounts, add --build-arg API_URL=https://… with the address of the backend.

FROM node:24-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# the address is written into the pages, and decides which protections they ask the browser for, so it has to be known when they are made
ARG SITE_URL=http://127.0.0.1:3000
ENV SITE_URL=$SITE_URL
# where the backend is, also fixed now; without it there are no accounts
ARG API_URL=
ENV API_URL=$API_URL
ARG CONTACT_EMAIL=
ENV CONTACT_EMAIL=$CONTACT_EMAIL
RUN npm run build:standalone

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 NEXT_TELEMETRY_DISABLED=1
# the privacy page reads these when it is opened
ARG API_URL=
ARG CONTACT_EMAIL=
ENV API_URL=$API_URL CONTACT_EMAIL=$CONTACT_EMAIL
COPY --from=build --chown=node:node /app/.next/standalone ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD ["node", "-e", "fetch('http://127.0.0.1:' + process.env.PORT + '/').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server.js"]
