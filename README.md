# 桃花养老院

一个文字经营类 H5 小游戏。30 户人家在桃花园区安家，聘请服务、布置院落、打理自留地、经营邻里集市，还能在桂花食堂请客、到梅花棋牌室下五子棋。

服务端是 Node.js 原生 HTTP + SQLite（`node:sqlite`），无第三方依赖；前端是原生 ES Module + SVG，无构建步骤。

---

## 快速开始

**运行环境**建议使用 Node.js 24。本次在 Node.js 24.22.3 验证了启动、存档升级、备份恢复和回归测试。使用内置 `node:sqlite`，无需安装 npm 包。

```bash
# 用演示名单起一个本地实例（不碰正式名单与正式存档）
# 注意：PEACH_DB 与 PEACH_ROSTER 必须是绝对路径 —— server.mjs 启动后会 chdir 到 app/
ROOT="$(pwd)"                                  # Windows Git Bash 用 "$(pwd -W)"
PORT=3000 \
PEACH_ROSTER="$ROOT/app/roster.demo.json" \
PEACH_DB="$ROOT/state/dev.sqlite" \
node start.mjs
```

浏览器打开 `http://127.0.0.1:3000`，输入演示昵称（如「小桃」）并设置入住码即可进入。

> 正式名单在 `private/roster.json`（见下文「名单说明」）。想用正式名单，把 `PEACH_ROSTER` 指向它的绝对路径即可。

**两个容易踩的坑**：

- `PEACH_DB` / `PEACH_ROSTER` 用相对路径会启动失败——`server.mjs` 会先 `chdir` 到 `app/` 再解析。
- 端口由 `start.mjs` 按 `PORT` 决定（平台约定），**它会覆盖 `PEACH_PORT`**。要换端口请设 `PORT`。

运行测试（只用演示名单与独立临时库，不会读写正式存档）：

```bash
cd app && node test.mjs
```

---

## 环境变量

| 变量 | 说明 | 默认 |
|---|---|---|
| `PEACH_DB` | SQLite 存档**绝对路径** | 无（必填） |
| `PEACH_ROSTER` | 名单 JSON **绝对路径** | 无（必填） |
| `PORT` | 监听端口（经 `start.mjs` 转成 `PEACH_PORT`） | `3000` |
| `PEACH_HOST` | 监听地址 | `127.0.0.1` |
| `PEACH_PORT` | 监听端口（**直接跑 `app/server.mjs` 时使用**，经 `start.mjs` 会被 `PORT` 覆盖） | `8765` |
| `PEACH_ORIGIN` | 站点源，用于 `/api/` 的 Origin 校验 | 不校验 |
| `PEACH_PROXY` | 设为 `caddy` 时从 `X-Real-IP` 取客户端 IP | 按连接地址 |

`start.mjs` 是托管平台启动包装：把平台的 `PORT` 映射为 `PEACH_PORT`、绑定 `0.0.0.0`，并为存档与名单补上绝对路径。直接用 `node app/server.mjs` 启动也可以，但必须自行设置绝对路径的 `PEACH_DB` 与 `PEACH_ROSTER`（此时端口用 `PEACH_PORT`）。

---

## 目录结构

```
.
├── app/
│   ├── server.mjs        HTTP 服务、静态资源白名单、Origin 校验、只读状态接口
│   ├── engine.mjs        全部游戏规则（单个 apply() switch）、存档读写、轮换算法
│   ├── access.mjs        昵称白名单校验、入住码派生（scrypt）、会话令牌、限流
│   ├── schema.sql        SQLite 建表（存档 / 入住码 / 会话）
│   ├── status.mjs        运维：只读汇总（仅输出数字，不含昵称与凭据）
│   ├── maintenance.mjs   运维：存档备份（输出含住户数据，切勿公开）
│   ├── reset-access.mjs  运维：重置某组的入住码
│   ├── test.mjs          回归测试（47 项）
│   ├── roster.demo.json  演示名单（虚构昵称，可公开）
│   └── public/
│       ├── index.html    入口页
│       ├── app.mjs       前端主控：登录、导航、各页面渲染
│       ├── catalog.mjs   数值配置：地价、风格价、服务价、摆件
│       ├── commons.mjs   9 处公共设施：到达文案与活动结果取用
│       ├── copy.mjs      文案池聚合与轮换工具（前后端共用）
│       ├── copy-*.mjs    32 个文案池 × 100 条 = 3200 条
│       ├── park*.mjs     园区全景 SVG 的分区绘制
│       ├── market.mjs    海棠集市：买卖摆件、二手交易、仓库退还
│       ├── farm*.mjs     自留地、养殖、行情与食堂采购
│       ├── dining*.mjs   桂花食堂菜单、付款、请柬与小票
│       ├── chess.mjs     梅花棋牌室、观战与回放
│       ├── garden.js / house.js / room.js  院落与房间的 SVG 绘制
│       └── style.css / park.css
├── private/
│   └── roster.json       正式名单（30 组 47 个昵称）
├── start.mjs             托管平台启动包装
├── package.json
└── docs/
    ├── CONTEXT.md        业务规则口径与架构约束（改代码前必读）
    ├── DECISIONS.md      已拍板的决策与取舍理由
    └── CHANGELOG.md      版本记录
```

---

## 玩法与规则口径

金额内部一律用**金币整数**；展示时除以 10000 记作「万」。只有一种货币。

| 项目 | 规则 |
|---|---|
| 初始资金 | 1000 万金币 |
| 院落 | 30 块地，地价 100～274 万（`100 + 6×序号`），面积 105～395 ㎡ |
| 风格 | 房屋外观 / 庭院景观 / 室内装修 各 8 款，价格 35～320 万 |
| 服务 | 5 个工种（管家/保洁/厨师/园丁/司机）× 4 种模式，费用 5～19 万 |
| 摆件 | 5 种，12～32 万；可摆放、挂售给邻居、按实付价退还 |
| **每日签到** | +10 万金币；要求已入住；按北京时间自然日，每天一次 |
| **搬家** | 只换地皮，按**地价差额**结算（搬贵补、搬便宜退），**不收手续费**；院名、风格、摆件、服务原样跟随 |
| **逐件退货** | 所有购买的东西都能退还给系统，**每件单独退、按实付价扣 5% 交易税**（实退 = 实付 × 95%） |
| **服务定数** | 每个工种配 5 台机器人 + 5 名真人（共 50 个实体）；独享独占 1 个，共享最多 3 户共用 1 个；总能力 150 |
| **文案轮换** | 9 处公共设施 × 3 个池 + 5 个服务工种 = 32 个池 × 100 条 = 3200 条 |

### 退货的三个约束

- **使用中的风格不能直接退**，需先换一套。
- **服务允许直接退正在使用的那款**（退后该工种无人服务，同时释放名额），避免超限住户死锁。
- **摆件按实际支付价退**（商店价或二手成交价）。若按原价退，会出现「低价买入→按原价退系统」的套利。

### 退房 vs 搬家

- 想换地方且不想损失 5% → 用**搬家**（园区点选空地）。
- 想彻底退出该地块 → 入住证里的**整院退还**（地皮 + 当前三件风格逐件计税）或**只退地皮**（保留已购风格）。
- 房子只能退还给系统，**不能在玩家之间交易**；二手集市只流通摆件。

---

## 架构要点

**存档是单行 JSON blob**（`courtyard_world.body.people[uid]`）。新增字段不需要 DDL 迁移，但所有读取处必须 `??` 兜底——老存档和备份恢复可能没有该字段。

**并发控制**：乐观锁 `rev` + 每户 `version` + 请求去重 `request`。前端每次动作带上 `version`，服务端不匹配返回 409。

**文案轮换用「种子 + 指针」，不存已用列表**：每户存一个随机 `seed` 和各池指针，排列由 `orderOf(key, seed, n)` 确定性重算（mulberry32 PRNG + FNV-1a 哈希 + Fisher-Yates 洗牌）；园区层 `w.ring[poolKey]` 记录每池最近 30 条已发索引，取用时跳过环内条目。这样同一住户走完一轮前不重复、跨住户尽量错开，而存档体积恒定。若存已用列表，30 户 × 32 池 × 100 会让每次整库重写暴涨到数百 KB。

**服务端下发索引，前端按索引取文案**（`textAt(key, index)`），避免两端算法漂移。索引越界、缺失或为负数时一律回落第 0 条。

**共享服务只传给共用同一实体的同组住户**（最多另外 2 户），文案索引随事件一起下发，同组看到同一句。

**静态资源走白名单**：仅 `^[a-zA-Z0-9_-]+\.(?:html|m?js|css|svg)$` 可访问，其余一律 404。服务端源码、名单、存档均不可通过 HTTP 读取。

**会话令牌走请求体**（`key` 字段），同时保留 `Authorization` 头兼容。原因是部分托管平台的网关会剥离 `Authorization` 头，只放在头里会导致登录后反复跳回登录页。

---

## 运维脚本

三个脚本都需要直接访问数据库，只能在能读写存档的机器上执行：

```bash
PEACH_DB=/abs/state/peach.sqlite PEACH_ROSTER=/abs/private/roster.json node app/status.mjs        # 只读汇总
PEACH_DB=/abs/state/peach.sqlite PEACH_ROSTER=/abs/private/roster.json node app/maintenance.mjs backup  # 备份
PEACH_DB=/abs/state/peach.sqlite PEACH_ROSTER=/abs/private/roster.json node app/reset-access.mjs  # 重置入住码
```

`status.mjs` 只输出数字与布尔（名单组数、已认领数、玩家数、入住户数、完整性），不含昵称、组号、令牌或存档内容。

`maintenance.mjs` 的输出**包含住户数据与会话令牌哈希**，不要提交到仓库或公开分享。

另有只读接口 `GET /api/status`，返回与 `status.mjs` 相同的汇总数字，供无法执行脚本的环境（如无 shell 的托管沙箱）使用。

---

## 名单说明

`private/roster.json` 是**正式住户名单**：30 组、47 个昵称，同组昵称共享入住码与进度。

- 名单决定谁可以进入游戏。校验流程：昵称 → 名单内 → 首次认领时设置入住码（scrypt 派生，盐随户存储）→ 之后凭昵称 + 入住码换取会话令牌。
- `app/roster.demo.json` 是**演示名单**：30 组、60 个虚构昵称，与正式名单无重合，用于本地开发与测试。

名单缺失时服务无法启动（`server.mjs` 启动即断言）。

---

## 部署

### 已有玩家的实例升级

1. 发布前记录原实例 `GET /api/status` 的 `claimed`、`players`、`houses` 和 `integrity`，并保留可恢复的数据库备份。可使用托管平台的持久卷快照，或在能访问数据库的环境运行上文的备份脚本。SQLite 开启 WAL 时不要只复制正在使用的主文件。
2. 在原实例更新代码，沿用原持久化目录、`PEACH_DB` 和 `PEACH_ROSTER`。启动包装默认使用项目根目录下的 `state/peach.sqlite` 和 `private/roster.json`。部署包不要包含本地 `state/`、测试库、备份或演示启动脚本。详见 [D18](docs/DECISIONS.md#d18-发布前必须移走-state)。
3. 本次继续使用 `residents-v1` 和现有三张表，无需导入数据或重置入住码。农场、棋局和食堂的新增字段按需初始化。更新后刷新旧页面，让浏览器加载与后端配套的结账代码。
4. 开放游戏前再次核对上述状态和老住户的院落、余额、物品。若人数意外归零，先暂停写入并检查原数据库挂载。路径错误时 SQLite 可能创建空库，单看 `integrity: true` 无法确认旧存档是否已加载。

### 启动命令

当前线上实例由 WorkBuddy 托管平台运行，入口 `start.mjs`，只暴露单个 HTTP 端口：

```bash
node start.mjs   # 平台注入 PORT，应用监听 0.0.0.0:$PORT
```

访问需要平台签发的 sharecode（网关校验），链接形如 `https://<域名>/?sharecode=<码>`。

**平台限制**（已在实际运行中确认）：沙箱无 shell，因此 `status.mjs`、`maintenance.mjs backup`、`reset-access.mjs` 与 `test.mjs` **都无法在线执行**；`/healthz` 会被网关拦截；存档跨「同沙箱重新发布」不丢数据，但跨沙箱重启的持久性没有文档保证。生产环境请务必自行安排存档备份。

---

## 已知限制

- 存档为单行 JSON，整库读写。30 户规模下没有问题，量级再上一个数量级需要改为按户分片。
- 摆件退货按实付价退，老数据没有记录实付价时兜底按原价退，存在一次性的套利敞口（已在决策中接受）。
- 退货按 95% 即时到账，而挂售给邻居净额上限同为 95% 但需等买家——玩家集市会因此萎缩，属规则副作用而非缺陷。

---

## 文档

- [`docs/CONTEXT.md`](docs/CONTEXT.md) —— 业务规则口径与架构约束，改代码前必读
- [`docs/DECISIONS.md`](docs/DECISIONS.md) —— 已拍板的决策与取舍理由
- [`docs/CHANGELOG.md`](docs/CHANGELOG.md) —— 版本记录
