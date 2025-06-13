FROM node:20-alpine AS dev
WORKDIR /app

COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ .

EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]

FROM node:20-alpine AS build
WORKDIR /app

COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ .

RUN npm run build

FROM nginx:stable-alpine AS prod

COPY --from=build /app/build /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]