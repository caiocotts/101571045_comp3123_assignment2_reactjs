FROM node:24-alpine AS deps
WORKDIR /app
RUN npm install --global pnpm@12.3.4
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --prod --frozen-lockfile

FROM alpine:3.25
RUN apk add --no-cache libstdc++ \
	&& addgroup -S node && adduser -S -G node node
COPY --from=deps /usr/local/bin/node /usr/local/bin/node
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY *.ts ./
COPY api ./api
COPY middleware ./middleware
COPY model ./model
COPY services ./services
RUN mkdir uploads logs && chown node:node uploads logs
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=3s --start-period=10s --retries=3 \
	CMD wget -qO- http://127.0.0.1:3000/health || exit 1
CMD ["node", "main.ts"]
