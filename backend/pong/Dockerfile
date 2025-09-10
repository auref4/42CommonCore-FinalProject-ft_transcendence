FROM node:24-alpine

WORKDIR /app

RUN apk add --no-cache python3 py3-setuptools make g++ bash

COPY package.json package-lock.json ./

RUN npm i

COPY tsconfig.json ./

COPY src ./src

RUN npm run build

CMD [ "npm", "run", "start" ]
