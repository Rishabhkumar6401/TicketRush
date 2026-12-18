# Production image for the API. Build it on the server itself, so it works on x86 and ARM.
FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production

# Install packages first: this layer is reused until package.json changes.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY scripts ./scripts
COPY migrations ./migrations

USER node
EXPOSE 4000

# Apply new migrations, then start the API.
# "exec" makes node the main process, so it receives SIGTERM and shuts down cleanly.
CMD ["sh", "-c", "node scripts/migrate.js && exec node src/server.js"]
