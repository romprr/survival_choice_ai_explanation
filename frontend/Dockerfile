FROM node:20-alpine AS dev
WORKDIR /app

COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ .

EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

FROM node:20 AS build

WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci

COPY frontend/ .

RUN npm run build

FROM node:20-alpine AS prod
ENV NODE_ENV=production
WORKDIR /app

COPY --from=build /app/build ./build
COPY --from=build /app/package*.json ./
RUN npm ci --omit=dev

EXPOSE 3000

CMD ["node", "build"]