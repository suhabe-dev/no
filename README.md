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

> 说明：重复迁移脚本（20251022 批次）已清理，迁移目录当前均为唯一文件。

### 5. 迁移自检（强烈建议）

`supabase/migrations/` 下现有 20 个迁移。为了防止「代码写了但迁移没执行」导致功能静默失效，项目提供了只读自检脚本：

1. 打开 Supabase SQL Editor
2. 整段粘贴 `supabase/verify_migrations.sql` 并运行
3. 查看 Messages 面板的 NOTICE 输出，每个迁移会显示 `[OK]` 或 `[缺失]`，末尾列出**需要补跑的迁移清单**

脚本只做查询、不修改数据，可反复运行。若显示缺失，按文件名顺序在 SQL Editor 补跑对应迁移即可。

近期新增、需重点确认已执行的迁移：

| 迁移 | 支撑功能 |
|------|----------|
| `20251217120000_add_to_cart_function.sql` | 购物车原子加购 RPC |
| `20251218120000_secure_credit_verification.sql` | 实名认证收紧 |
| `20251219120000_create_orders_and_checkout.sql` | 订单表 + 原子结算 RPC |
| `20251219130000_admin_verification_review.sql` | 管理员审核后台 |
| `20251220120000_order_status_flow.sql` | 订单状态流转 + 库存回滚 |
| `20251220130000_notifications.sql` | 站内信通知 |
| `20251220140000_verification_notifications.sql` | 审核结果通知 |
| `20251220150000_product_reviews.sql` | 商品评价 |
| `20251220160000_rental_flow.sql` | 农机租赁闭环 |
| `20251220170000_repair_order_flow.sql` | 维修工单闭环 |
| `20251220180000_favorites.sql` | 收藏系统 |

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

## 实名审核管理

管理员可在 `/admin`（登录后导航栏「审核管理」入口，仅管理员可见）审核用户提交的实名认证材料。

- 管理员身份用独立白名单表 `admin_users` 管理（**不是** users.role，避免用户改自己 profile 提权）。
- 审核动作走 `review_verification` 数据库函数，函数内二次校验管理员身份，只允许处理待审核记录。
- 证件存于私有 Storage bucket，审核页通过临时签名 URL 预览。

**首次设置管理员**：执行 `20251219130000_admin_verification_review.sql` 迁移后，在 Supabase SQL Editor 运行：

```sql
INSERT INTO admin_users (user_id)
SELECT id FROM users WHERE email = '你的管理员邮箱@example.com'
ON CONFLICT (user_id) DO NOTHING;
```

撤销管理员：`DELETE FROM admin_users WHERE user_id = (SELECT id FROM users WHERE email = '...');`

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
