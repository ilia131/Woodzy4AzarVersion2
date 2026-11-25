FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY frontend/src ./frontend/src
COPY admin-frontend ./admin-frontend
WORKDIR /app/admin-frontend
RUN npm ci && npm run build && npm prune --omit=dev

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production WOODZY_APP=admin NODE_OPTIONS=--max-old-space-size=256
COPY --from=build --chown=node:node /app/admin-frontend ./
USER node
EXPOSE 3001
CMD ["npm", "start"]
