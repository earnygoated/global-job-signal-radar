FROM node:20-alpine

WORKDIR /app

COPY package.json ./
COPY public ./public
COPY src ./src
COPY README.md ./README.md
COPY LIVE_INTEGRATION_BLUEPRINT.md ./LIVE_INTEGRATION_BLUEPRINT.md

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["node", "src/server.js"]
