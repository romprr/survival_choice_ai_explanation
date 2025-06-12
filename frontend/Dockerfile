# Étape de build
FROM node:20 AS build

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .

RUN npm run build

FROM node:20-alpine
ENV NODE_ENV=production
WORKDIR /app

COPY --from=build /app/package*.json ./
RUN npm ci --omit=dev

EXPOSE 3000

CMD ["node", "build"]
