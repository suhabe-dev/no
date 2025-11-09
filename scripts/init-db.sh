#!/bin/bash

# 数据库初始化脚本
# 用于在本地环境初始化数据库

set -e

# 配置
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_NAME="${DB_NAME:-agricultural_platform}"
DB_USER="${DB_USER:-postgres}"
DB_PASSWORD="${DB_PASSWORD:-postgres}"

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  农业服务平台 - 数据库初始化脚本${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""

# 检查 PostgreSQL 是否运行
echo -e "${YELLOW}检查 PostgreSQL 连接...${NC}"
if ! pg_isready -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" > /dev/null 2>&1; then
    echo -e "${RED}错误: 无法连接到 PostgreSQL${NC}"
    echo "请确保 PostgreSQL 正在运行，或者使用 Docker Compose:"
    echo "  docker-compose up -d postgres"
    exit 1
fi
echo -e "${GREEN}✓ PostgreSQL 连接成功${NC}"
echo ""

# 创建数据库（如果不存在）
echo -e "${YELLOW}创建数据库 $DB_NAME...${NC}"
PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -tc "SELECT 1 FROM pg_database WHERE datname = '$DB_NAME'" | grep -q 1 || \
PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -c "CREATE DATABASE $DB_NAME"
echo -e "${GREEN}✓ 数据库已就绪${NC}"
echo ""

# 应用迁移文件
echo -e "${YELLOW}应用数据库迁移...${NC}"
MIGRATION_DIR="./supabase/migrations"

if [ ! -d "$MIGRATION_DIR" ]; then
    echo -e "${RED}错误: 找不到迁移目录 $MIGRATION_DIR${NC}"
    exit 1
fi

# 按顺序应用迁移
for migration in "$MIGRATION_DIR"/*.sql; do
    if [ -f "$migration" ]; then
        echo -e "  应用迁移: ${YELLOW}$(basename "$migration")${NC}"
        PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f "$migration" > /dev/null 2>&1
        if [ $? -eq 0 ]; then
            echo -e "  ${GREEN}✓ 成功${NC}"
        else
            echo -e "  ${RED}✗ 失败${NC}"
            echo -e "${RED}错误: 迁移失败 - $(basename "$migration")${NC}"
            exit 1
        fi
    fi
done
echo ""

# 显示数据库状态
echo -e "${YELLOW}数据库状态:${NC}"
PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "\dt" 2>/dev/null | head -20
echo ""

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  数据库初始化完成！${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo "数据库连接信息:"
echo "  Host: $DB_HOST"
echo "  Port: $DB_PORT"
echo "  Database: $DB_NAME"
echo "  User: $DB_USER"
echo ""
echo "连接字符串:"
echo "  postgresql://$DB_USER:$DB_PASSWORD@$DB_HOST:$DB_PORT/$DB_NAME"
echo ""
