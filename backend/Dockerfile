FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY config ./config
COPY migrations ./migrations
USER node
EXPOSE 4000
CMD ["sh", "-c", "node dist/db/run-migrate.js && node dist/db/seed-users.js && node dist/db/seed-assets.js && node dist/index.js"]