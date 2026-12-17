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

> 注意：迁移目录当前存在重复脚本（20251022 批次是 20251013~17 批次的副本），重复执行可能报错。详见项目代码审查记录。

## 可用脚本

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动开发服务器 |
| `npm run build` | 生产构建 |
| `npm run preview` | 预览生产构建 |
| `npm run lint` | ESLint 检查 |
| `npm run typecheck` | TypeScript 类型检查 |

## Edge Functions

`supabase/functions/` 下有两个 Deno Edge Function：

| 函数 | 说明 |
|------|------|
| `weather` | 聚合天气数据查询 |
| `generate-pest-warning` | 基于智谱 GLM 生成病虫害预警 |

> 这两个函数当前把第三方 API Key 硬编码在源码里，正式部署前必须改为环境变量并轮换密钥。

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
