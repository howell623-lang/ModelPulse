# ModelPulse Roadmap

> 当前焦点：**Phase 1（开源免费版 Web MVP，M0–M3）已全部完成**；下一阶段为 Phase 2（M4：桌面菜单栏客户端）。

## Phase 1: 开源免费版 Web MVP（M0–M3）

### M0: 数据源验证与配置定稿
- [x] ~~确定项目目录结构、`models.config.ts` 数据结构与 `/api/status` 精简 JSON Schema~~
- [x] ~~编写独立验证脚本 `scripts/verify-sources.ts`~~
- [x] ~~实测 10 家模型（海外 4 + 国内 6）公开状态页与 OpenRouter 遥测接口，输出 PASS/FAIL 报告~~

### M1: 后端聚合与估算引擎
- [x] ~~初始化 Next.js (App Router) + TypeScript + Tailwind CSS 工程~~
- [x] ~~实现多源定时抓取、内存缓存与单源失败平滑降级兜底~~
- [x] ~~实现双时区潮汐权重、众包防刷上报与 3 场景拥堵打分算法（0-35 绿 / 36-70 橙 / 71-100 红）~~
- [x] ~~暴露 `/api/status`（顶层预留可选 `sponsor` 字段）与 `/api/report` 接口并附带验收脚本~~

### M2: 极简前端看板与筛选提醒
- [x] ~~实现区域切换（全部 / 海外 / 国内）与“我的订阅”本地配置抽屉~~
- [x] ~~实现顶部一句话决策、3 场景切换开关与实时路况卡片列表~~
- [x] ~~实现“我正在用”状态追踪、浏览器轻量通知及众包“很卡”上报按钮~~
- [x] ~~消费 `/api/status` 的 `sponsor` 字段渲染底部极简原生赞助位与桌面版/Pro 预告~~

### M3: 开源发布准备与上线
- [x] ~~编写中英双语 `README.md` 与 `README_CN.md`（含 PR 新增模型指南）~~
- [x] ~~添加 MIT `LICENSE`、Vercel 一键部署配置、`vercel.json` 与 `.env.example`~~
- [x] ~~60 秒自动刷新优化（后端 60s TTL、前端 60s 轮询、可见状态提示与 `visibilitychange` 节能控制）~~
- [ ] Vercel 生产部署上线（`/` 与 `/api/status` 线上实测 HTTP 200）

---

## Phase 2: 桌面端商业化演进（M4 规划）

### M4: 桌面菜单栏与 Agent 联动切换（规划中）
- [ ] 免费版桌面端：顶部菜单栏状态图标 + 弹出卡片实时拥堵分 + 底部单行原生赞助位
- [ ] Pro 版能力：顶部栏常驻拥堵数字、主动拥堵切换弹窗提醒、不限订阅数、高频刷新、去赞助位
- [ ] Pro 核心卖点“一键切换 Agent 模型”：本地配置文件改写 / CLI 脚本 / 本地 Webhook 钩子联动，无钩子时一键直达网页/客户端
