FROM node:22-alpine AS builder

WORKDIR /app
COPY backend/package*.json ./
RUN npm ci --omit=dev=false
COPY backend/ ./
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY backend/package*.json ./

EXPOSE 8080
CMD ["node", "dist/index.js"]
