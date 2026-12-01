# syntax=docker/dockerfile:1
FROM node:22-slim AS base
RUN npm install -g pnpm@12.21.0
WORKDIR /app

FROM base AS build
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm --filter @loanly/shared build \
 && pnpm --filter @loanly/auth build \
 && pnpm --filter @loanly/web build

FROM build AS tools
CMD ["sh", "-c", "pnpm db:migrate && pnpm db:seed"]

FROM build AS auth
ENV NODE_ENV=production
EXPOSE 4000
CMD ["node", "apps/auth/dist/main.js"]

FROM node:22-slim AS web
ENV NODE_ENV=production PORT=3000
WORKDIR /app
COPY --from=build /app/apps/web/.output ./.output
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
