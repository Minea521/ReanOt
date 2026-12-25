# syntax=docker/dockerfile:1
FROM node:20-alpine AS build

WORKDIR /app

# npm's download cache survives between builds (BuildKit cache mount), so adding a package only
# downloads that package. `npm ci` installs exactly what package-lock.json says.
COPY package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci

COPY . .
# Build, then drop dev dependencies so the final image can reuse this node_modules (no second install).
RUN npm run build && npm prune --omit=dev

FROM node:20-alpine

WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist

EXPOSE 3000

CMD ["node", "dist/main"]
