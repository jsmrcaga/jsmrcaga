FROM node:26.12.1-alpine

ARG NODE_ENV=production
ENV NODE_ENV=$NODE_ENV

WORKDIR /app

COPY --from=monorepo ./package.json ./package-lock.json /app
COPY --from=monorepo ./apps/mcp /app/apps/mcp
COPY --from=monorepo ./apps/transmission-api /app/apps/transmission-api

RUN npm ci -w apps/mcp

CMD ["npm", "start", "-w", "apps/mcp"]
