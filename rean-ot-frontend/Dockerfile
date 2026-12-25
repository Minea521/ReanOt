# syntax=docker/dockerfile:1
FROM node:20-alpine AS build

WORKDIR /app

# Copy the lockfile too: without it npm re-resolves every version on every build (slow).
# The cache mount keeps downloaded packages between builds.
COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci

COPY . .
RUN npm run build-only

FROM node:20-alpine

RUN --mount=type=cache,target=/root/.npm npm install -g serve

COPY --from=build /app/dist /app/dist

EXPOSE 8088

CMD ["serve", "-s", "/app/dist", "-l", "8088"]
