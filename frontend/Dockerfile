FROM node:24-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm i

COPY tsconfig.json index.html vite.config.js ./

COPY src ./src

RUN npm run build

FROM nginx:1.27.5-alpine

RUN apk update && apk add --no-cache openssl

RUN mkdir /etc/nginx/tls

COPY /conf/nginx.conf /etc/nginx/nginx.conf
COPY ./avatar/default.png /usr/share/nginx/html/avatar/
COPY ./favicon/favicon.ico /usr/share/nginx/html/

COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 443

