# Built from the repository root: docker build -f apps/client-admin/Dockerfile .
FROM node:24-alpine AS build
WORKDIR /app
RUN npm install -g pnpm@12.28.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY packages/client-core/package.json packages/client-core/
COPY packages/client-ui/package.json packages/client-ui/
COPY apps/client-admin/package.json apps/client-admin/
RUN pnpm install --frozen-lockfile --ignore-scripts
COPY . .
RUN pnpm build

FROM node:24-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production PORT=3400 HOSTNAME=0.0.0.0
COPY --from=build /app/apps/client-admin/.next/standalone ./
COPY --from=build /app/apps/client-admin/.next/static ./apps/client-admin/.next/static
USER node
EXPOSE 3400
CMD ["node", "apps/client-admin/server.js"]
