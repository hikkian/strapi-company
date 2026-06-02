ARG BASE_IMAGE=node:20-bookworm-slim
FROM ${BASE_IMAGE} AS base

ARG STRAPI_BUILD_MODE=development

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm install --legacy-peer-deps

COPY . .

ENV NODE_ENV=${STRAPI_BUILD_MODE}
RUN if [ "$STRAPI_BUILD_MODE" = "production" ]; then \
			node node_modules/@strapi/strapi/bin/strapi.js build && npm prune --omit=dev --legacy-peer-deps; \
		fi

EXPOSE 1337

CMD ["node", "node_modules/@strapi/strapi/bin/strapi.js", "start"]