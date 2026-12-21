# Build from repository root: docker build -f backend/Dockerfile .
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run typecheck && npx tsc -p apps/api/tsconfig.build.json && npx tsc -p apps/chatbot/tsconfig.build.json

FROM node:22-alpine
ENV NODE_ENV=production APP_MODE=supabase COOKIE_SECURE=true COOKIE_SAMESITE=none HOST=0.0.0.0 PORT=3000
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
COPY --from=build /app/supabase ./supabase
USER node
EXPOSE 3000
CMD ["node", "dist/api/apps/api/src/main.js"]
