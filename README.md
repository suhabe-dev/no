# 农租惠 · 智慧农业服务平台

基于 React + TypeScript + Vite + Supabase 的智慧农业平台，提供农资供应、农机租赁、维护检测、作业处方、灾虫害预警、农产品销售等功能。

## 技术栈

- **前端**：React 18 + TypeScript + Vite 5
- **样式**：Tailwind CSS 3
- **后端 / 数据库**：Supabase（Postgres + Auth + Edge Functions）
- **图标**：lucide-react

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env`，填入你自己的 Supabase 项目配置：

```bash
cp .env.example .env
```

编辑 `.env`：

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

> URL 和 anon key 在 Supabase 控制台 → Project Settings → API 中获取。
> `.env` 已在 `.gitignore` 中，不会被提交。

### 3. 启动开发服务器

```bash
npm run dev
```

浏览器打开终端提示的地址（默认 http://localhost:5173）。

### 4. 数据库初始化

`supabase/migrations/` 下是数据库迁移脚本，需要按文件名顺序在 Supabase SQL Editor 中执行，或通过 Supabase CLI 推送：

```bash
supabase db push
```

> 说明：重复迁移脚本（20251022 批次）已清理，迁移目录当前均为唯一文件。以下两个迁移新增于审查之后，需手动在 SQL Editor 执行：
>
> - `20251217120000_add_to_cart_function.sql` — 购物车原子加购 RPC
> - `20251218120000_secure_credit_verification.sql` — 实名认证收紧（执行后未审核用户无法租车）
> - `20251219120000_create_orders_and_checkout.sql` — 订单表 + 原子结算 RPC（结算功能依赖此迁移）

## 可用脚本

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动开发服务器 |
| `npm run build` | 生产构建 |
| `npm run preview` | 预览生产构建 |
| `npm run lint` | ESLint 检查 |
| `npm run typecheck` | TypeScript 类型检查 |

## 订单与结算

农资购物车已补齐下单闭环：`购物车 → 确认订单(/checkout) → 我的订单(/orders)`。

- 结算通过数据库函数 `checkout_from_cart` 在一个事务内完成「校验库存 → 写入订单和明细 → 扣减库存 → 清空购物车」，避免并发超卖。
- 订单明细记录下单时的商品名/单价快照，历史订单不受商品后续改价影响。
- 用户只能查看自己的订单；订单状态由后台流转，前端不可自改。
- 当前支付方式为**货到付款**，在线支付尚未接入。

## Edge Functions

`supabase/functions/` 下有三个 Deno Edge Function：

| 函数 | 说明 |
|------|------|
| `weather` | 聚合天气数据查询（需 `JUHE_API_KEY`） |
| `generate-pest-warning` | 基于智谱 GLM 生成病虫害预警（需 `ZHIPU_API_KEY`） |
| `generate-prescription` | 基于智谱 GLM，按作物/面积/土壤/种植历史生成施肥、灌溉、轮作方案（需 `ZHIPU_API_KEY`） |

> 作业处方方案由真实大模型根据用户输入实时生成，不再使用前端写死的示例数据。

> 第三方 API Key 不再硬编码，改为通过 Supabase Edge Function Secret 注入。部署前需设置：
>
> ```bash
> supabase secrets set JUHE_API_KEY=<聚合天气key>
> supabase secrets set ZHIPU_API_KEY=<智谱key>
> ```
>
> 密钥只在服务端环境变量中读取，不会进入前端。**注意：旧密钥曾硬编码并提交到 Git 历史，务必到对应平台吊销并轮换。**

## 目录结构

```
src/
├── components/   # 通用 UI 组件
├── contexts/     # React Context（认证）
├── lib/          # Supabase 客户端
├── pages/        # 页面组件
├── App.tsx       # 应用入口 / 页面路由（当前为 state 切换）
└── main.tsx
supabase/
├── functions/    # Edge Functions
└── migrations/   # 数据库迁移
```
