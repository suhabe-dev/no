#!/bin/bash

# 数据库恢复脚本
# 用于从备份文件恢复数据库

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
NC='\033[0m'

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  数据库恢复工具${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""

# 检查是否提供了备份文件
if [ -z "$1" ]; then
    echo -e "${RED}错误: 请提供备份文件路径${NC}"
    echo ""
    echo "用法: $0 <backup-file>"
    echo ""
    echo "示例:"
    echo "  $0 backups/backup_agricultural_platform_20250109_120000.sql.gz"
    echo ""
    echo "可用的备份文件:"
    ls -lh ./backups/*.sql.gz 2>/dev/null | awk '{print "  " $9 " (" $5 ")"}'
    exit 1
fi

BACKUP_FILE="$1"

# 检查备份文件是否存在
if [ ! -f "$BACKUP_FILE" ]; then
    echo -e "${RED}错误: 找不到备份文件 $BACKUP_FILE${NC}"
    exit 1
fi

# 显示警告
echo -e "${RED}警告: 此操作将覆盖现有数据库！${NC}"
echo ""
echo "数据库: $DB_NAME"
echo "备份文件: $BACKUP_FILE"
echo ""
read -p "确认要继续吗? (yes/no): " CONFIRM

if [ "$CONFIRM" != "yes" ]; then
    echo "已取消操作"
    exit 0
fi

# 解压备份文件（如果是压缩的）
TEMP_FILE=""
if [[ "$BACKUP_FILE" == *.gz ]]; then
    echo ""
    echo -e "${YELLOW}正在解压备份文件...${NC}"
    TEMP_FILE="/tmp/restore_temp_$(date +%s).sql"
    gunzip -c "$BACKUP_FILE" > "$TEMP_FILE"
    RESTORE_FILE="$TEMP_FILE"
    echo -e "${GREEN}✓ 解压完成${NC}"
else
    RESTORE_FILE="$BACKUP_FILE"
fi

# 终止所有连接到数据库的会话
echo ""
echo -e "${YELLOW}正在断开现有数据库连接...${NC}"
PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -c \
    "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '$DB_NAME' AND pid <> pg_backend_pid();" \
    > /dev/null 2>&1 || true
echo -e "${GREEN}✓ 已断开连接${NC}"

# 删除并重建数据库
echo ""
echo -e "${YELLOW}正在重建数据库...${NC}"
PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -c "DROP DATABASE IF EXISTS $DB_NAME;" > /dev/null 2>&1
PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d postgres -c "CREATE DATABASE $DB_NAME;" > /dev/null 2>&1
echo -e "${GREEN}✓ 数据库已重建${NC}"

# 恢复数据
echo ""
echo -e "${YELLOW}正在恢复数据...${NC}"
PGPASSWORD="$DB_PASSWORD" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" < "$RESTORE_FILE"

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ 数据恢复完成${NC}"
else
    echo -e "${RED}✗ 数据恢复失败${NC}"
    exit 1
fi

# 清理临时文件
if [ -n "$TEMP_FILE" ]; then
    rm -f "$TEMP_FILE"
fi

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  数据库恢复完成！${NC}"
echo -e "${GREEN}========================================${NC}"
