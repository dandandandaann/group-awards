FROM node:22 AS build
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG BUGSINK_DSN_WEB=""
ARG SENTRY_ENVIRONMENT=production
RUN if [ -n "$BUGSINK_DSN_WEB" ]; then \
      printf '%s' "$BUGSINK_DSN_WEB" | grep -Eq '^https://[A-Za-z0-9]+@[A-Za-z0-9.-]+/[0-9]+$' \
        || { echo "BUGSINK_DSN_WEB is not a valid DSN" >&2; exit 1; }; \
      printf "export const BUGSINK_DSN = '%s';\n" "$BUGSINK_DSN_WEB" > src/app/core/telemetry.config.ts; \
      printf '%s' "$SENTRY_ENVIRONMENT" | grep -Eq '^[a-z0-9-]{1,32}$' \
        || { echo "SENTRY_ENVIRONMENT is invalid" >&2; exit 1; }; \
      printf "export const SENTRY_ENVIRONMENT = '%s';\n" "$SENTRY_ENVIRONMENT" >> src/app/core/telemetry.config.ts; \
    fi
RUN npm run build

FROM nginx:alpine
COPY --from=build /src/dist/frontend/browser /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY security-headers.conf /etc/nginx/snippets/security-headers.conf
