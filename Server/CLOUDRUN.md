# 微信云托管（Cloud Run）部署说明 · thunderbolt main-server

本目录已为微信云托管做好容器化与配置改造：

- 根目录新增 `Dockerfile`、`.dockerignore`
- `apps/main-server/assets/configs/production.config.toml`：不含真实密钥的生产配置模板
- `libraries/config/lib/utils/create-config-factory.util.ts`：支持用环境变量覆盖 TOML 配置
- `main.ts`：监听端口支持 `PORT`，Redis 适配器改为读取配置（不再写死 localhost）
- `app.module.ts`：BullMQ 队列连接改为读取 Redis 配置
- `user.module.ts` / `wechat.service.ts`：JWT 密钥与微信 appid/secret 改为读取配置/环境变量（已移除源码中的旧硬编码 secret）
- `assets/scripts/drizzle/migrations/`：建表 SQL（`0000` 基础表；`0001`/`0002`/`0003` 执裁闭环表，供新库初始化或已有库升级）
- 新增 `src/officiating/` 执裁模块：发布预检/草稿/发布、裁判任务与评分卡、确认/锁定、排名快照、锁定后更正案（第二人复核）、显式晋级映射与应用；管理员发布页与裁判/裁判长工作台在小程序 `packages/judge` 分包

## 一、控制台准备（你提供的信息）

- 小程序 AppID：`wx30210de7443375e3`
- 云托管环境 ID：`prod-d2gwgztbm4482bb16`
- 建议服务名：`thunderbolt-server`（若用其它名字，同步改小程序 `utils/config.js` 或「我的 → 云托管设置」）
- 服务端口：`3000`

步骤：

1. 用小程序管理员微信登录 [微信云托管控制台](https://cloud.weixin.qq.com/)，选择环境 `prod-d2gwgztbm4482bb16`。
2. 「服务管理 → 新建服务」：服务名称填 `thunderbolt-server`。
   - 「允许公网访问」：如果还要保留裁判端 Flutter App / Web 后台调这个后端，**请开启**；如果只给小程序用，可关闭（`callContainer` 走内网链路，不依赖公网）。
3. 准备 MySQL（必须 MySQL 8.0.13 及以上，项目查询用到了 `JSON_TABLE` / `JSON_ARRAYAGG`）：
   - 可用云托管「数据库」里新建 MySQL 8.0.13+，或使用已有高版本 MySQL；创建后执行 `SELECT VERSION();` 确认版本号不低于 8.0.13。
   - 新库首次初始化：直接导入 `Thunder/CloudRun/schema.sql`（已包含执裁模块全部新表），或按顺序执行 `apps/main-server/assets/scripts/drizzle/migrations/0000_eminent_titanium_man.sql`、`0001_famous_master_chief.sql`、`0002_dapper_kabuki.sql`、`0003_sad_goblin_queen.sql`。
   - 已有数据升级：部署新服务**之前**，先在现有库依次执行 `0001_famous_master_chief.sql`、`0002_dapper_kabuki.sql`、`0003_sad_goblin_queen.sql`（迁移不会随服务启动自动执行；`0002` 为 `officiating_publications` 增加 `judgeOfficialIds`）。
   - 已有数据迁移：也可用 `mysqldump` 从旧库导出再导入新库。
   - 字符集建议 `utf8mb4`，库名使用 `kt_battle`。
4. 准备 Redis：云托管没有内置 Redis，需要另备（腾讯云 Redis 或你现有 Redis，保证云托管服务可访问）。现有服务端把 Redis 用于缓存、BullMQ 队列与 Socket.IO 适配器。
5. 「服务设置 → 基本信息 → 环境变量」填入下表（至少 MySQL / Redis / JWT / 微信 8-10 项）：

| 环境变量 | 必填 | 说明 / 示例 |
|---|---|---|
| `MYSQL_HOST` | 是 | MySQL 地址，如 `10.x.x.x` 或域名 |
| `MYSQL_PORT` | 否 | 默认 3306 |
| `MYSQL_USER` | 是 | 数据库账号 |
| `MYSQL_PASSWORD` | 是 | 数据库密码 |
| `MYSQL_DATABASE` | 是 | 库名，如 `kt_battle` |
| `REDIS_HOST` | 是 | Redis 地址 |
| `REDIS_PORT` | 否 | 默认 6379 |
| `REDIS_PASSWORD` | 是* | 有密码必填 |
| `REDIS_USERNAME` | 否 | Redis 6+ ACL 用户名 |
| `REDIS_DB` | 否 | 默认 0 |
| `REDIS_KEY_PREFIX` | 否 | 如 `thunderbolt_breaking` |
| `JWT_SECRET` | 是 | 随机长字符串（如 `openssl rand -hex 32`） |
| `WECHAT_APPID` | 是 | `wx30210de7443375e3` |
| `WECHAT_APPSECRET` | 是 | 小程序后台「开发管理 → 开发设置」里的 AppSecret（不要提交到仓库） |
| `LOG_LEVEL` | 否 | `log` / `debug` / `error`，默认 `log` |
| `SWAGGER_EXPOSE` | 否 | `false`（默认） |
| `BULL_BOARD_USERNAME` / `BULL_BOARD_PASSWORD` | 否 | Bull Board 队列管理页 Basic Auth 账号密码；不配置则 `/api/queues` 拒绝访问 |
| `PORT` | 否 | 一般不用设，服务端口填 3000 即可 |
| `SOCKET_PORT` | 否 | 内部 TCP 微服务端口，默认 3001，不用设 |
| `COS_BUCKET` | 否 | 对象存储桶名，默认取 `production.config.toml` 的 `cos.bucket`（当前环境已填好） |
| `COS_REGION` | 否 | 对象存储地域，默认 `ap-shanghai` |
| `COS_PUBLIC_BASE_URL` | 否 | 上传后返回的链接前缀，默认 `https://<bucket>.tcb.qcloud.la` |

> 说明：`NODE_ENV=production` 已在镜像里设定，服务加载 `production.config.toml` 的默认值；上表环境变量会覆盖对应配置项。

## 二、部署

### 方式 A：手动上传代码包（最直接）

控制台服务 →「部署发布」→ 选择「手动上传代码包」：

- 上传包：`Thunder/CloudRun/thunderbolt-server-cloudrun.zip`（约 0.6 MB，小于 2MiB 限制；已剔除 `node_modules`、本地测试配置、测试用例和旧密钥）
- 目标目录：留空（根目录）
- Dockerfile：`Dockerfile`
- 端口：`3000`
- 首次发布按控制台提示配环境变量；发布后等待构建完成，状态变为线上版本。

也可以直接在服务端仓库本地运行打包（产物同上）：见仓库根 `CLOUDRUN.md` 所在目录的说明；或把 `thunderbolt-server-511` 推送到 Git 仓库后「绑定 GitHub / GitLab / Gitee 仓库」用流水线部署（Dockerfile 在根目录即可）。

### 方式 B：本地镜像（需 Docker daemon 可用）

```bash
docker build -t thunderbolt-server .
docker run --rm -p 3000:3000 --env-file .env.production thunderbolt-server
```

> 说明：当前机器有 `docker` 命令但 Docker daemon 未启动，因此本次**未实际执行 `docker build`**；已完成等价的本地验证（`npm ci`、`npm run build`、`NODE_ENV=production` 启动并监听 `PORT`、请求路由返回预期业务错误）。镜像构建首次在云托管侧执行时如遇问题，可把构建日志发我。

## 三、部署后检查

1. 云托管控制台查看版本日志，应看到 Nest 启动、无 Redis / MySQL 连接报错。
2. 小程序端无需配置 request 合法域名；在「微信公众平台 → 设置 → 功能设置 → 基础库最低版本设置」确保 ≥ `2.23.0`（`wx.cloud.callContainer` 要求）。
3. 小程序「登录」页底部可查看/修改服务名（默认读取 `utils/config.js` 的 `thunderbolt-server`）。
4. 测试链路：微信登录 → 赛季/赛事加载 → 提交报名 → 租户管理员账号在「检录工作台」审核/检录。
5. 执裁链路：租户管理员在「我的 → 执裁发布」选择赛事/赛项/阶段/场次完成预检并发布 → 裁判用管理员页显示的登录码在登录页「工作人员」页签登录 → 横屏评分提交 → 首页「待评分/已提交/已结束」查看进度 → 裁判长在「裁判长复核」确认并锁定结果/排名 → 锁定后可发起更正案并由另一名裁判长或主评审复核 → 管理员在「晋级编排」保存并应用显式槽位映射。
   - 发布前置：场次必须已落库且选手已确定、恰好一个计分轮、有有效裁判账号及独立裁判长/主评审；小程序新增 `packages/admin` 管理页（创建赛季/赛事、项目、报名活动、阶段、赛程编排与生成场次、裁判/官员），场次由 `POST /api/v1/matches/:matchId/schedules/units/:unitId/generate` 生成；规则版本仍通过 `POST /api/v1/officiating/admin/rules` 配置（默认规则自动生效）。
6. 图片上传（Web 管理后台「上传图片」按钮）：`POST /api/v1/uploads/images`，仅租户管理员，仅 png/jpg/webp 且 ≤ 1MB。服务端在容器内调 `/_/cos/getauth` 取临时密钥、`/_/cos/metaid/encode` 取文件元数据，再用 COS SDK 上传，返回 `https://<bucket>.tcb.qcloud.la/web-admin/<tenantId>/<yyyyMM>/<uuid>.<ext>`。
   - 前置条件：云托管控制台已开通「对象存储」；「云调用」里开放接口服务已授权 `/_/cos/getauth` 与 `/_/cos/metaid/encode`；「对象存储 → 存储权限」需允许文件被公开读取，否则返回的链接打不开。
   - 排错：失败时接口返回业务码 `000_001_007_004`（`UPLOAD_STORAGE_FAILED`），真实原因见服务日志「对象存储上传失败」。

## 四、本次改动清单（相对 thunderbolt-server-511 原代码）

- 新增：`Dockerfile`、`.dockerignore`、`CLOUDRUN.md`、`apps/main-server/assets/configs/production.config.toml`、`apps/main-server/assets/scripts/drizzle/migrations/0000_eminent_titanium_man.sql`（由 drizzle-kit 生成）
- 新增执裁模块：`apps/main-server/src/officiating/`（领域规则/精确计分/发布预检发布/任务评分/复核锁定/排名/更正/晋级）、`shared/schemas/officiating.schema.ts` 及 7 张基础表 + 3 张 P4 表、迁移 `0001_famous_master_chief.sql` / `0002_dapper_kabuki.sql` / `0003_sad_goblin_queen.sql`
- 修改：
  - `user/presentation/controller/auth.controller.ts`：`code-sign-in` 支持 `headJudge`/`chair` 角色登录
  - `manage/application/service/official.service.ts`：为 `callRoom`/`checkIn` 等需登录工作人员也创建账号/登录码
  - `query/official-query/official-query.service.ts`：公开 officials 接口移除 `loginCode`，管理员登录码改由受保护的执裁发布 setup 接口返回
  - `shared/exception/exception-translator.filter.ts`：保留 `HttpException` 状态码与消息（执裁模块 400/403/404/409 可正确透传）
  - `app.module.ts`：注册 `OfficiatingModule`
- 以下为既有云托管改造：
  - 修改：
  - `libraries/config/lib/utils/create-config-factory.util.ts`：环境变量覆盖配置
  - `libraries/config/package.json`、`libraries/drizzle-mysql/package.json`：补 `main/types`，生产构建产物可直接被 require
  - `apps/main-server/src/main.ts`：Redis 配置传参、监听 `PORT`
  - `apps/main-server/src/socket/adapters/redis-stream.adapter.ts`：Redis 连接参数化
  - `apps/main-server/src/app.module.ts`：BullMQ 连接读取 Redis 配置
  - `apps/main-server/src/user/user.module.ts`：JWT secret 读取配置
  - `apps/main-server/src/user/application/service/wechat.service.ts`：微信 appid/secret 读取环境变量/配置，并处理微信接口 errcode，移除源码里的硬编码旧密钥
  - `apps/main-server/src/data/auth.middleware.ts`：Bull Board 的 Basic Auth 账号密码改为环境变量（未配置则拒绝访问），移除源码硬编码口令
- 保留：`development.config.toml` 等本地配置未动（镜像构建时通过 `.dockerignore` 排除）。
- 注意：`apps/main-server/assets/scripts/drizzle/seed.ts` 等种子脚本含测试账号数据，未打进上传包，也不要在生产执行。

## 五、已知边界

- 只部署了 `main-server`；`socket-server`（裁判端实时大屏/评分推送）未单独部署，裁判端采用可见时 8 秒轮询，小程序选手端不使用 Socket。
- Redis 不在云托管套餐内，需自备并计费。
- 微信 `WECHAT_APPID` 必须与 `wx30210de7443375e3` 对应，且 `WECHAT_APPSECRET` 为该小程序真实密钥，否则 `code2Session` 会报 `微信登录失败：invalid appsecret`。
- 执裁首版边界：仅单轮计分场次；排名仅支持 `selection` / `soloStandings` 海选阶段且范围内场次结果全部锁定、并列必须裁判长明确排序；暂未实现选手 walkover/DSQ/no-contest 赛果事件与多轮合成；规则版本仅提供后端接口（小程序发布页可选择已有规则版本，无拖拽编辑器）；未在真实数据库上执行迁移/端到端集成测试，也未在目标平板实测横屏与触控，需按上线清单先在测试库和真机验收。
- 公开 `GET /v1/matches/:matchId/officials` 已不再返回登录码；若 Flutter 裁判端或其它旧客户端依赖该字段，需改为通过管理员发布页获取登录码或更新调用方。
