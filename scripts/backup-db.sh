#!/bin/bash

# 数据库备份脚本
# 用于定期备份 PostgreSQL 数据库

set -e

# 配置
DB_HOST="${DB_HOST:-localhost}"
DB_PORT="${DB_PORT:-5432}"
DB_NAME="${DB_NAME:-agricultural_platform}"
DB_USER="${DB_USER:-postgres}"
DB_PASSWORD="${DB_PASSWORD:-postgres}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-7}"

# 颜色输出
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# 创建备份目录
mkdir -p "$BACKUP_DIR"

# 生成备份文件名
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/backup_${DB_NAME}_${TIMESTAMP}.sql"
BACKUP_COMPRESSED="$BACKUP_DIR/backup_${DB_NAME}_${TIMESTAMP}.sql.gz"

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  开始备份数据库${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo "数据库: $DB_NAME"
echo "时间: $(date '+%Y-%m-%d %H:%M:%S')"
echo ""

# 执行备份
echo -e "${YELLOW}正在备份...${NC}"
PGPASSWORD="$DB_PASSWORD" pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" > "$BACKUP_FILE"

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ 备份完成${NC}"

    # 压缩备份文件
    echo -e "${YELLOW}正在压缩...${NC}"
    gzip "$BACKUP_FILE"
    echo -e "${GREEN}✓ 压缩完成${NC}"

    # 显示备份文件信息
    BACKUP_SIZE=$(du -h "$BACKUP_COMPRESSED" | cut -f1)
    echo ""
    echo "备份文件: $BACKUP_COMPRESSED"
    echo "文件大小: $BACKUP_SIZE"
else
    echo -e "${RED}✗ 备份失败${NC}"
    exit 1
fi

# 清理旧备份
echo ""
echo -e "${YELLOW}清理超过 $RETENTION_DAYS 天的旧备份...${NC}"
find "$BACKUP_DIR" -name "backup_${DB_NAME}_*.sql.gz" -mtime +$RETENTION_DAYS -delete
REMAINING_BACKUPS=$(ls -1 "$BACKUP_DIR"/backup_${DB_NAME}_*.sql.gz 2>/dev/null | wc -l)
echo -e "${GREEN}✓ 清理完成，剩余 $REMAINING_BACKUPS 个备份文件${NC}"

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  备份任务完成！${NC}"
echo -e "${GREEN}========================================${NC}"
