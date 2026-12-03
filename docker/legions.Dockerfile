# Chess Legions as a static site under /legions/ (outofbook.net/legions). nginx adds the
# COOP/COEP headers that make the page cross-origin isolated (onnxruntime threads).
#   docker build -f docker/legions.Dockerfile -t chess-legions .
FROM node:22-slim AS build
WORKDIR /repo
COPY package.json package-lock.json ./
COPY packages/core/package.json packages/core/
COPY packages/legions/package.json packages/legions/
COPY packages/engines/package.json packages/engines/
COPY apps/web/package.json apps/web/
COPY apps/api/package.json apps/api/
COPY apps/legions/package.json apps/legions/
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run assets && npm run build:book && BASE=/legions/ PLAIN_HTTP=1 npm run build -w @outofbook/chess-legions

FROM nginx:1.27-alpine
COPY docker/legions-nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/legions/dist /usr/share/nginx/html/legions
EXPOSE 8080
