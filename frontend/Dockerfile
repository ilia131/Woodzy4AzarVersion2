FROM node:22-bookworm-slim AS source
ENV NEXT_TELEMETRY_DISABLED=1
COPY --chown=node:node frontend/ /home/node/storefront/
WORKDIR /home/node/storefront
USER node

FROM source AS development
RUN --mount=type=secret,id=npm_ca,mode=0444 \
    if [ -f /run/secrets/npm_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/npm_ca; fi \
    && npm ci --no-audit --no-fund
EXPOSE 3002
CMD ["npm", "run", "dev", "--", "--hostname", "0.0.0.0", "--port", "3002"]

FROM source AS build
RUN --mount=type=secret,id=npm_ca,mode=0444 \
    if [ -f /run/secrets/npm_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/npm_ca; fi \
    && npm ci --no-audit --no-fund \
    && rm -rf "$HOME/.npm" \
    && npm run build \
    && mv .next/standalone /tmp/runtime \
    && rm -rf node_modules \
    && cp -a .next/static /tmp/runtime/.next/static \
    && cp -a public /tmp/runtime/public \
    && rm -rf .next

FROM node:22-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3002
COPY --from=build --chown=node:node /tmp/runtime ./
USER node
EXPOSE 3002
CMD ["node", "server.js"]
