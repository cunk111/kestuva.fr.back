FROM docker.io/library/node:26.15.1-bookworm-slim AS build
WORKDIR /app
RUN npm install --global pnpm@12.31.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
# The token that reads the contract on GitHub Packages. A secret of the build never stays in the image.
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc pnpm install --frozen-lockfile --ignore-scripts
COPY . .
RUN pnpm build && pnpm prune --prod --ignore-scripts

# Distroless: no shell or package manager in the image that runs in production.
FROM gcr.io/distroless/nodejs26-debian13:nonroot AS runtime
WORKDIR /app
ENV NODE_ENV=production \
	HOST=0.0.0.0 \
	PORT=4000
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/migrations ./migrations
COPY --from=build /app/content ./content
EXPOSE 4000
# To prepare the database, run instead dist/commands/migrate-database.js, then save-demo-user.js and
# save-products.js from the same folder.
CMD ["dist/main.js"]
