# 快速开始指南

本指南将帮助您在 5 分钟内启动本地开发环境。

## 前置条件

确保已安装：
- Node.js 18+
- Docker 和 Docker Compose

## 方式一：使用 Supabase CLI（推荐）

### 1. 安装 Supabase CLI

```bash
# macOS
brew install supabase/tap/supabase

# Windows (Scoop)
scoop bucket add supabase https://github.com/supabase/scoop-bucket.git
scoop install supabase

# 或使用 npm
npm install -g supabase
```

### 2. 启动本地 Supabase

```bash
# 初始化 Supabase（首次运行）
supabase init

# 启动所有服务
supabase start
```

记录输出的 API URL 和 anon key。

### 3. 配置环境变量

创建 `.env.local` 文件：

```bash
cp .env.example .env.local
```

编辑 `.env.local`，填入 Supabase CLI 输出的信息：

```env
VITE_SUPABASE_URL=http://localhost:54321
VITE_SUPABASE_ANON_KEY=<your-anon-key>
```

### 4. 应用数据库迁移

```bash
# 重置数据库并应用所有迁移
supabase db reset
```

### 5. 启动前端应用

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

访问 http://localhost:5173

### 6. 访问管理界面

Supabase Studio: http://localhost:54323

---

## 方式二：使用 Docker Compose

### 1. 启动所有服务

```bash
# 启动 PostgreSQL 和其他服务
docker-compose up -d
```

### 2. 初始化数据库

```bash
# 运行初始化脚本
./scripts/init-db.sh
```

### 3. 配置环境变量

创建 `.env.local`：

```env
VITE_SUPABASE_URL=http://localhost:3000
VITE_SUPABASE_ANON_KEY=your-jwt-token
```

### 4. 启动前端应用

```bash
npm install
npm run dev
```

---

## 方式三：最简单方式（仅前端）

如果暂时不需要完整后端：

```bash
# 1. 安装依赖
npm install

# 2. 使用现有云端 Supabase（保持 .env 文件不变）
npm run dev
```

---

## 验证安装

### 检查数据库连接

```bash
# 如果使用 Supabase CLI
supabase db ping

# 如果使用 Docker Compose
docker exec -it agricultural_postgres psql -U postgres -c "SELECT version();"
```

### 检查前端应用

访问 http://localhost:5173，您应该看到：
- 首页加载正常
- 可以注册/登录
- 可以浏览农机租赁信息

---

## 常用命令

### Supabase CLI

```bash
# 查看服务状态
supabase status

# 停止服务
supabase stop

# 查看日志
supabase logs

# 打开数据库 Studio
supabase studio
```

### Docker Compose

```bash
# 查看运行状态
docker-compose ps

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down

# 重启服务
docker-compose restart
```

### 前端应用

```bash
# 开发模式
npm run dev

# 构建生产版本
npm run build

# 预览生产构建
npm run preview

# 类型检查
npm run typecheck

# 代码检查
npm run lint
```

---

## 故障排除

### 问题 1: 端口已被占用

```bash
# 查找占用端口的进程
lsof -i :5173  # 前端
lsof -i :54321 # Supabase API

# 杀死进程或更改端口
```

### 问题 2: Docker 容器启动失败

```bash
# 清理并重新启动
docker-compose down -v
docker-compose up -d
```

### 问题 3: 数据库连接失败

检查：
1. PostgreSQL 是否在运行
2. 端口配置是否正确
3. 数据库凭据是否正确

```bash
# 测试连接
psql postgresql://postgres:postgres@localhost:5432/agricultural_platform
```

### 问题 4: npm install 失败

```bash
# 清理缓存重试
rm -rf node_modules package-lock.json
npm cache clean --force
npm install
```

---

## 下一步

- 查看完整的 [本地部署指南](./LOCAL_DEPLOYMENT.md)
- 了解 [数据库架构](./supabase/migrations/)
- 阅读 [开发文档](./README.md)

---

## 获取帮助

遇到问题？

1. 检查日志文件
2. 查看 GitHub Issues
3. 参考 Supabase 官方文档

---

**祝您开发愉快！** 🚀
