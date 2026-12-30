# 微信云托管（Cloud Run）镜像：Thunderbolt main-server（NestJS）
# 构建：docker build -t thunderbolt-server .
# 运行：docker run -p 3000:3000 --env-file .env thunderbolt-server

FROM node:22-bookworm-slim AS build
WORKDIR /app

ENV NPM_CONFIG_FUND=false \
    NPM_CONFIG_AUDIT=false

# 先复制 workspace 清单，利用 Docker 层缓存安装依赖
COPY package.json package-lock.json ./
COPY apps/main-server/package.json ./apps/main-server/package.json
COPY apps/socket-server/package.json ./apps/socket-server/package.json
COPY libraries/config/package.json ./libraries/config/package.json
COPY libraries/drizzle-mysql/package.json ./libraries/drizzle-mysql/package.json
RUN npm ci

# 复制源码并编译 main-server（会同时构建 libraries/config）
COPY tsconfig.json ./
COPY libraries ./libraries
COPY apps/main-server/tsconfig.json ./apps/main-server/tsconfig.json
COPY apps/main-server/src ./apps/main-server/src
COPY apps/main-server/assets ./apps/main-server/assets
RUN npm run build --workspace=@thunderbolt-breaking/main-server

FROM node:22-bookworm-slim AS runtime
WORKDIR /app

ENV NODE_ENV=production \
    TZ=Asia/Shanghai

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/libraries/config/package.json ./libraries/config/package.json
COPY --from=build /app/libraries/config/dist ./libraries/config/dist
COPY --from=build /app/libraries/drizzle-mysql/package.json ./libraries/drizzle-mysql/package.json
COPY --from=build /app/apps/main-server/package.json ./apps/main-server/package.json
COPY --from=build /app/apps/main-server/dist ./apps/main-server/dist
COPY --from=build /app/apps/main-server/assets ./apps/main-server/assets

EXPOSE 3000
CMD ["node", "apps/main-server/dist/main.js"]
