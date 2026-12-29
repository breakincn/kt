# 开跳街舞赛事系统 选手端小程序（原生微信小程序）

把 Thunderbolt 原有的 Flutter 选手端（`thunderbolt_app`）按**微信小程序原生**（WXML / WXSS / JS）重写，直接对接 Thunderbolt NestJS 服务端（`thunderbolt-server-511`，REST `/api` 前缀 + v1 版本）。

当前已切换为 **B 方案：微信云托管（Cloud Run）**：
- 云托管环境 ID：`prod-d2gwgztbm4482bb16`
- 云托管服务名：`thunderbolt-server`（可在登录页 / 我的页修改）
- 小程序端通过 `wx.cloud.callContainer` 走微信内网链路调用后端，**不再需要在小程序后台配置 request 合法域名**。

## 已接通的后端能力

| 模块 | 页面 | 对接接口 |
|---|---|---|
| 微信登录 | `pages/login/login` | `POST /wechat-quickly-sign-in`（code→openid 一键登录）、`POST /wechat-sign-in`（绑定已有账号）、`POST /wechat-sign-up`（注册并绑定） |
| 账号密码登录 | `pages/login/login` | `POST /sign-in`（选手 / 租户管理员） |
| 会话与令牌 | `utils/request.js` | `Authorization: Bearer`，令牌过期自动 `POST /refresh-access-token` 后重试；`DELETE /sign-out` 登出 |
| 赛季 / 赛事 / 项目 | `pages/seasons`、`season-detail`、`matches`、`match-detail`、`activity-detail` | `GET /v1/seasons`、`/v1/seasons/:id`、`/v1/matches`、`/v1/matches/:id`、`/v1/matches/:matchId/events`、`/v1/match/:matchId/activities`、`/v1/activities/:id` 及对应简介 |
| 报名 | `pages/registration` | `POST /v1/activities/:activityId/applications`（`basic{name,phone,representId}` + `profiles[]`） |
| 我的报名 | `pages/applications`、`application-detail` | `GET /v1/applications/submit_by_me` |
| 运动员资料 | `pages/me` | `GET /v1/athlete`、`PATCH /v1/athlete`（无档案时自动建档） |
| 报名审核 / 检录 | `pages/checkin`（租户管理员） | `GET /v1/activities/:activityId/applications`、`POST /v1/applications/:id/approve`、`/reject`、`/check-in` |

## 报名与检录流程

1. 选手用微信登录（首次使用：注册并绑定微信；已有账号：绑定已有账号），或直接用账号密码登录。
2. 在「赛事」里选择赛事 → 报名项目 → 查看项目详情（报名/检录时间、费用、要求）→ 立即报名，填写真实姓名、手机号（选填身份证号、紧急联系人）后提交，进入「报名」查看状态。
3. 租户管理员（账号密码登录）在「赛事详情 / 报名」进入**检录工作台**：选赛事 → 选报名项目 → 待审核里「通过 / 驳回」；通过后按活动配置进入「待检录」，现场点「检录」后变为「已检录」。
4. 选手侧状态会随服务端流转：`待审核 → 已通过 / 未通过 / 待检录 → 已检录`。

## 启动与配置（云托管模式）

1. **先部署服务端**：按 `Thunderbolt/App/thunderbolt/thunderbolt-server-511/CLOUDRUN.md` 把 `thunderbolt-server-511` 部署到同一环境 `prod-d2gwgztbm4482bb16`，服务名 `thunderbolt-server`、端口 `3000`。
2. **基础库要求**：`wx.cloud.callContainer` 需要基础库 **2.23.0 及以上**；在小程序后台「设置 → 功能设置 → 基础库最低版本设置」设为 `2.23.0` 以上。`app.js` 的 `onLaunch` 已调用 `wx.cloud.init()`。
3. 用微信开发者工具导入本目录（`project.config.json` 的 `appid` 为 `wx30210de7443375e3`，`miniprogramRoot` 为 `./`）。
4. 传输方式、环境 ID、服务名在 `utils/config.js` 中配置；服务名也可在「登录」页底部或「我的 → 云托管设置」里修改（云托管控制台的服务名称需保持一致）。
5. 如果临时需要直连 HTTP 调试：`utils/config.js` 仍保留 `getBaseUrl()/setBaseUrl()` 与 `TRANSPORT_HTTP`，把 transport 切到 `http` 才需要在小程序后台配置 request 合法域名并在开发者工具勾选「不校验合法域名」；云托管模式下无需这些配置。

## 目录结构

```
app.js / app.json / app.wxss      全局入口（含 wx.cloud.init）、页面与 TabBar、公共样式
utils/config.js                   云托管环境 ID / 服务名 / 传输方式（默认 cloudrun）+ HTTP 备用配置
utils/session.js                  登录态与角色
utils/request.js                  wx.cloud.callContainer 封装（含 HTTP 备用）、错误归一化、令牌自动刷新
utils/api.js                      服务端接口清单
utils/format.js                   时间、状态、枚举与报错文案映射
utils/ui.js                       轻提示、确认框、错误处理
pages/index                       启动分流
pages/login                       微信登录 / 注册绑定 / 绑定已有账号 / 账号登录 / 云托管信息
pages/seasons, season-detail      赛季列表与赛季详情（含简介、旗下赛事）
pages/matches, match-detail       赛事列表（搜索、分页）与赛事详情（含报名项目、检录台入口）
pages/activity-detail             报名项目详情（时间、费用、要求、报名入口）
pages/registration                报名表单与提交
pages/applications, application-detail  我的报名列表与详情
pages/checkin                     报名审核 / 现场检录工作台（租户管理员）
pages/me                          账号、运动员资料、云托管设置、退出登录
```

## 边界说明

- 证件照 / 保险凭证上传项暂未做小程序端上传（服务端未提供 COS 临时密钥接口，原客户端内置了永久密钥）；当前提交时这两个字段为 `null`，页面已提示可现场补验。`提交报名` 接口允许二者为空。
- 团体项目当前一次提交一份选手档案（本人），队伍选择（`/v1/teams/owned|joined`）会作为 `representId` 传入；多成员批量档案待后续补充。
- 修改了一处服务端查询的空值保护：`thunderbolt-server-511/apps/main-server/src/query/application-query/application-query.service.ts` 中 `idCardPhoto / insurance` 为 `null` 时不再 `map` 报错（否则没有上传照片的报名会让检录工作台的列表接口报 500）。
- `callContainer` 限制：请求体 100KiB、响应包 1000KiB、超时上限 15 秒；当前选手端接口数据量均远小于限制。
