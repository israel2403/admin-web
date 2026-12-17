# syntax=docker/dockerfile:1
FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
# Lint and tests run inside the build: a failing check fails the image.
COPY . .
RUN npm run lint && npm test && npm run build

FROM nginxinc/nginx-unprivileged:1.29-alpine@sha256:0c79d56aee561a1d81c63f00eee5fb5fe29279560cdc55e91425133104c7fbe6
USER root
RUN apk upgrade --no-cache
USER 101
# Rendered at start-up by the image's entrypoint (envsubst) into /etc/nginx/conf.d.
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
ENV API_UPSTREAM=http://admin-api:3000 NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1
EXPOSE 8080
