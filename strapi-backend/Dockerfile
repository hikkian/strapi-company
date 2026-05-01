ARG BASE_IMAGE=node:20-bookworm-slim
FROM ${BASE_IMAGE} AS base

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm install --legacy-peer-deps

COPY . .

ENV NODE_ENV=production
RUN node node_modules/@strapi/strapi/bin/strapi.js build && npm prune --omit=dev --legacy-peer-deps

EXPOSE 1337

CMD ["node", "node_modules/@strapi/strapi/bin/strapi.js", "start"]