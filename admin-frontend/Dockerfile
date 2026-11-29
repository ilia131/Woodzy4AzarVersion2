FROM node:22-bookworm-slim AS source
ENV NEXT_TELEMETRY_DISABLED=1 WOODZY_APP=admin
COPY --chown=node:node frontend/src /home/node/frontend/src
COPY --chown=node:node admin-frontend/ /home/node/admin-frontend/
WORKDIR /home/node/admin-frontend
USER node

FROM source AS development
RUN --mount=type=secret,id=npm_ca,mode=0444 \
    if [ -f /run/secrets/npm_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/npm_ca; fi \
    && npm ci --no-audit --no-fund
EXPOSE 3001
CMD ["npm", "run", "dev", "--", "--hostname", "0.0.0.0"]

FROM source AS build
RUN --mount=type=secret,id=npm_ca,mode=0444 \
    if [ -f /run/secrets/npm_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/npm_ca; fi \
    && npm ci --ignore-scripts --no-audit --no-fund \
    && rm -rf "$HOME/.npm" \
    && npm run build \
    && mv .next/standalone /tmp/runtime \
    && rm -rf node_modules \
    && cp -a .next/static /tmp/runtime/.next/static \
    && rm -rf .next

FROM node:22-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production WOODZY_APP=admin NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 PORT=3001 NODE_OPTIONS=--max-old-space-size=256
COPY --from=build --chown=node:node /tmp/runtime ./
USER node
EXPOSE 3001
CMD ["node", "server.js"]
