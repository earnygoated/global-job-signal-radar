FROM node:22-alpine

WORKDIR /app

COPY package.json ./
COPY package-lock.json ./
COPY public ./public
COPY src ./src
COPY README.md ./README.md
COPY LIVE_INTEGRATION_BLUEPRINT.md ./LIVE_INTEGRATION_BLUEPRINT.md

RUN mkdir -p /app/data

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["node", "src/server.js"]
