# 本地部署指南

本指南将帮助您将项目完全迁移到本地环境，实现自主管理和部署。

## 目录

1. [前置要求](#前置要求)
2. [本地开发环境搭建](#本地开发环境搭建)
3. [数据库本地部署](#数据库本地部署)
4. [应用本地部署](#应用本地部署)
5. [生产环境部署](#生产环境部署)
6. [常见问题](#常见问题)

---

## 前置要求

在开始之前，请确保您的系统已安装以下软件：

### 必需软件

- **Node.js** (推荐 v18 或更高版本)
  ```bash
  node --version  # 检查版本
  ```

- **Docker & Docker Compose** (用于运行数据库和服务)
  ```bash
  docker --version
  docker-compose --version
  ```

- **Git** (用于版本控制)
  ```bash
  git --version
  ```

### 可选软件

- **PostgreSQL** (如果不使用 Docker)
- **Nginx** (用于生产环境反向代理)

---

## 本地开发环境搭建

### 1. 克隆项目

```bash
# 克隆项目到本地
git clone <your-repository-url>
cd project

# 安装依赖
npm install
```

### 2. 配置环境变量

创建本地环境变量文件：

```bash
cp .env.example .env.local
```

编辑 `.env.local` 文件：

```env
# 本地开发环境
VITE_SUPABASE_URL=http://localhost:54321
VITE_SUPABASE_ANON_KEY=your-local-anon-key

# 本地数据库连接（直接连接 PostgreSQL）
DATABASE_URL=postgresql://postgres:postgres@localhost:54322/postgres
```

### 3. 启动开发服务器

```bash
npm run dev
```

应用将在 `http://localhost:5173` 运行

---

## 数据库本地部署

您有两种选择：使用 Docker 部署 Supabase 本地环境，或直接使用 PostgreSQL。

### 方案 A: 使用 Supabase CLI（推荐）

Supabase CLI 可以在本地启动完整的 Supabase 环境，包括：
- PostgreSQL 数据库
- PostgREST API
- GoTrue 认证服务
- Realtime 服务
- Storage 存储服务

#### 1. 安装 Supabase CLI

```bash
# macOS / Linux
brew install supabase/tap/supabase

# Windows (使用 Scoop)
scoop bucket add supabase https://github.com/supabase/scoop-bucket.git
scoop install supabase

# 或使用 npm
npm install -g supabase
```

#### 2. 初始化 Supabase 项目

```bash
# 在项目根目录
supabase init
```

#### 3. 启动本地 Supabase

```bash
supabase start
```

启动后，您会看到类似以下的输出：

```
Started supabase local development setup.

         API URL: http://localhost:54321
     GraphQL URL: http://localhost:54321/graphql/v1
          DB URL: postgresql://postgres:postgres@localhost:54322/postgres
      Studio URL: http://localhost:54323
    Inbucket URL: http://localhost:54324
      JWT secret: super-secret-jwt-token-with-at-least-32-characters-long
        anon key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
service_role key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

#### 4. 应用数据库迁移

```bash
# 应用所有迁移文件
supabase db reset

# 或者手动应用每个迁移
psql postgresql://postgres:postgres@localhost:54322/postgres -f supabase/migrations/20251013073045_create_agricultural_platform_schema.sql
# ... 依次应用其他迁移文件
```

#### 5. 访问本地 Supabase Studio

打开浏览器访问 `http://localhost:54323` 即可使用图形化管理界面。

### 方案 B: 使用 Docker Compose 自定义部署

创建 `docker-compose.yml` 文件（项目已包含）。

#### 启动服务

```bash
docker-compose up -d
```

#### 应用数据库迁移

```bash
# 连接到 PostgreSQL 容器
docker exec -i postgres_db psql -U postgres -d agricultural_platform < supabase/migrations/20251013073045_create_agricultural_platform_schema.sql

# 或者使用脚本批量应用
for file in supabase/migrations/*.sql; do
  docker exec -i postgres_db psql -U postgres -d agricultural_platform < "$file"
done
```

### 方案 C: 直接使用 PostgreSQL

#### 1. 安装 PostgreSQL

```bash
# macOS
brew install postgresql@15
brew services start postgresql@15

# Ubuntu/Debian
sudo apt-get update
sudo apt-get install postgresql postgresql-contrib

# 启动服务
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

#### 2. 创建数据库和用户

```bash
# 登录 PostgreSQL
sudo -u postgres psql

# 在 psql 中执行
CREATE DATABASE agricultural_platform;
CREATE USER app_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE agricultural_platform TO app_user;
\q
```

#### 3. 应用迁移

```bash
# 按顺序应用所有迁移文件
psql -U app_user -d agricultural_platform -f supabase/migrations/20251013073045_create_agricultural_platform_schema.sql
psql -U app_user -d agricultural_platform -f supabase/migrations/20251014155215_enhance_maintenance_system.sql
# ... 继续应用其他迁移
```

#### 4. 配置认证服务

如果使用直接 PostgreSQL，您需要自己实现认证系统或使用第三方服务：

**选项 1：使用 Supabase GoTrue（独立部署）**

```bash
# 使用 Docker 运行 GoTrue
docker run -d \
  --name gotrue \
  -p 9999:9999 \
  -e GOTRUE_DB_DRIVER=postgres \
  -e DATABASE_URL="postgresql://app_user:your_password@host.docker.internal:5432/agricultural_platform" \
  -e GOTRUE_SITE_URL=http://localhost:5173 \
  -e GOTRUE_JWT_SECRET=your-super-secret-jwt-token-with-at-least-32-characters \
  supabase/gotrue:latest
```

**选项 2：使用其他认证方案**

- Auth0
- Firebase Authentication
- NextAuth.js
- Passport.js

---

## 应用本地部署

### 开发模式

```bash
npm run dev
```

### 构建生产版本

```bash
npm run build
```

构建产物将生成在 `dist/` 目录。

### 预览生产构建

```bash
npm run preview
```

---

## 生产环境部署

### 方案 A: 使用 Docker（推荐）

#### 1. 创建生产环境 Dockerfile

项目已包含 `Dockerfile`，内容如下：

```dockerfile
# 查看 Dockerfile 文件
```

#### 2. 构建镜像

```bash
docker build -t agricultural-platform:latest .
```

#### 3. 运行容器

```bash
docker run -d \
  --name agricultural-platform \
  -p 80:80 \
  -e VITE_SUPABASE_URL=http://your-server-ip:54321 \
  -e VITE_SUPABASE_ANON_KEY=your-anon-key \
  agricultural-platform:latest
```

### 方案 B: 使用传统服务器（Nginx）

#### 1. 构建生产版本

```bash
npm run build
```

#### 2. 安装 Nginx

```bash
# Ubuntu/Debian
sudo apt-get install nginx

# CentOS/RHEL
sudo yum install nginx
```

#### 3. 配置 Nginx

创建 `/etc/nginx/sites-available/agricultural-platform`：

```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /var/www/agricultural-platform;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # API 代理
    location /api/ {
        proxy_pass http://localhost:54321/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # 启用 gzip 压缩
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;
}
```

#### 4. 部署文件

```bash
# 复制构建文件到服务器
sudo cp -r dist/* /var/www/agricultural-platform/

# 启用站点
sudo ln -s /etc/nginx/sites-available/agricultural-platform /etc/nginx/sites-enabled/

# 测试配置
sudo nginx -t

# 重启 Nginx
sudo systemctl restart nginx
```

### 方案 C: 使用云平台

#### Vercel

```bash
# 安装 Vercel CLI
npm install -g vercel

# 部署
vercel
```

#### Netlify

```bash
# 安装 Netlify CLI
npm install -g netlify-cli

# 部署
netlify deploy --prod
```

---

## 环境变量配置

### 开发环境 (.env.local)

```env
VITE_SUPABASE_URL=http://localhost:54321
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 生产环境 (.env.production)

```env
VITE_SUPABASE_URL=https://your-domain.com/api
VITE_SUPABASE_ANON_KEY=your-production-anon-key
```

---

## 数据库备份和恢复

### 备份数据库

```bash
# 使用 pg_dump
pg_dump -U app_user -d agricultural_platform -F c -f backup_$(date +%Y%m%d).dump

# 或导出为 SQL 文件
pg_dump -U app_user -d agricultural_platform > backup_$(date +%Y%m%d).sql
```

### 恢复数据库

```bash
# 从 dump 文件恢复
pg_restore -U app_user -d agricultural_platform -c backup_20250109.dump

# 从 SQL 文件恢复
psql -U app_user -d agricultural_platform < backup_20250109.sql
```

### 自动备份脚本

创建 `backup.sh`：

```bash
#!/bin/bash
BACKUP_DIR="/var/backups/postgresql"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
DATABASE="agricultural_platform"
USER="app_user"

mkdir -p $BACKUP_DIR
pg_dump -U $USER -d $DATABASE -F c -f $BACKUP_DIR/backup_$TIMESTAMP.dump

# 保留最近 7 天的备份
find $BACKUP_DIR -name "backup_*.dump" -mtime +7 -delete
```

添加到 crontab：

```bash
# 每天凌晨 2 点备份
0 2 * * * /path/to/backup.sh
```

---

## 监控和日志

### 应用日志

```bash
# 查看 Docker 容器日志
docker logs -f agricultural-platform

# 查看 Nginx 日志
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

### 数据库监控

```bash
# 连接到数据库查看活动连接
psql -U app_user -d agricultural_platform -c "SELECT * FROM pg_stat_activity;"

# 查看数据库大小
psql -U app_user -d agricultural_platform -c "SELECT pg_database_size('agricultural_platform');"
```

---

## 常见问题

### Q1: 如何从云端 Supabase 导出数据？

```bash
# 使用 Supabase CLI
supabase db dump -f schema.sql

# 或使用 pg_dump 连接到远程数据库
pg_dump -h db.yzhknrwgdrhahbeqvtkz.supabase.co \
  -U postgres \
  -d postgres \
  -F c \
  -f production_backup.dump
```

### Q2: 如何迁移现有数据到本地数据库？

1. 从云端备份数据
2. 在本地创建数据库
3. 应用迁移文件
4. 恢复数据

```bash
# 应用迁移
supabase db reset

# 恢复数据
pg_restore -U app_user -d agricultural_platform -a production_backup.dump
```

### Q3: Edge Functions 如何在本地运行？

```bash
# 使用 Supabase CLI
supabase functions serve

# 或使用 Deno 直接运行
deno run --allow-net --allow-env supabase/functions/weather/index.ts
```

### Q4: 如何配置 HTTPS？

使用 Let's Encrypt 获取免费 SSL 证书：

```bash
# 安装 Certbot
sudo apt-get install certbot python3-certbot-nginx

# 获取证书
sudo certbot --nginx -d your-domain.com

# 自动续期
sudo certbot renew --dry-run
```

### Q5: 如何优化性能？

1. **启用数据库连接池**
2. **配置 Redis 缓存**
3. **使用 CDN 托管静态资源**
4. **启用 Gzip 压缩**
5. **配置 Nginx 缓存**

---

## 安全建议

1. **修改默认密码**：更改所有默认的数据库密码和 JWT 密钥
2. **启用防火墙**：只开放必要的端口
3. **定期更新**：及时更新依赖包和系统补丁
4. **备份策略**：建立自动备份机制
5. **监控日志**：定期检查异常访问

---

## 技术支持

如有问题，请：

1. 查看项目 GitHub Issues
2. 参考 Supabase 官方文档：https://supabase.com/docs
3. 参考 Vite 官方文档：https://vitejs.dev

---

## 更新日志

- 2025-01-09: 创建本地部署指南
