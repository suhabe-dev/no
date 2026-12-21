#!/usr/bin/env bash
# ============================================================================
# 农租惠 · Edge Functions 一键部署脚本
# ============================================================================
# 用法（在 Git Bash / bash 里执行）：
#   export SUPABASE_ACCESS_TOKEN=<Supabase 个人访问令牌>
#   export ZHIPU_API_KEY=<智谱 API Key>
#   export JUHE_API_KEY=<聚合数据天气 API Key>
#   bash supabase/deploy_functions.sh
#
# 获取 SUPABASE_ACCESS_TOKEN：
#   https://supabase.com/dashboard/account/tokens → Generate new token
#   （用 token 可以跳过交互式的 supabase login，便于一次跑完）
#
# 脚本会：设置 secrets → 部署 3 个函数 → 实测天气函数验证
# 可重复执行（幂等）。
# ============================================================================

set -euo pipefail

PROJECT_REF="rrmtfpmartoebwifxvgb"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

# 从本地凭证文件加载（已在 .gitignore 中忽略，不会进 git）
if [ -f ".deploy.env" ]; then
  set -a
  # shellcheck disable=SC1091
  source .deploy.env
  set +a
  echo "[i] 已从 .deploy.env 读取凭证"
fi

# --- 前置检查 ---------------------------------------------------------------
if ! command -v supabase >/dev/null 2>&1; then
  echo "[×] 未安装 Supabase CLI，请先执行：npm i -g supabase"
  exit 1
fi

# 认证支持两种方式：
#   1) .deploy.env 里提供 sbp_ 开头的 Personal Access Token（推荐，全自动）
#   2) 已执行过 supabase login（浏览器授权），此时忽略非 sbp_ 的值，用 CLI 登录态
# 注意：sb_secret_ / sb_publishable_ 是项目级 key，不能用于 Management API 部署。
if [ -n "${SUPABASE_ACCESS_TOKEN:-}" ] && [[ "$SUPABASE_ACCESS_TOKEN" == sbp_* ]]; then
  export SUPABASE_ACCESS_TOKEN
  echo "[i] 使用 Personal Access Token 认证"
else
  unset SUPABASE_ACCESS_TOKEN
  echo "[i] 未检测到 sbp_ token，改用 supabase login 的本地登录态"
fi

: "${ZHIPU_API_KEY:?[×] 缺少 ZHIPU_API_KEY（智谱开放平台 open.bigmodel.cn）}"
: "${JUHE_API_KEY:?[×] 缺少 JUHE_API_KEY（聚合数据 dashboard.juhe.cn）}"

# 从 .env 读取 anon / publishable key 用于部署后验证（不写入任何提交）
ANON_KEY="$(grep -E '^VITE_SUPABASE_ANON_KEY=' .env 2>/dev/null | cut -d= -f2- | tr -d '\r' || true)"

# CLI 3.x 用 --remote=<ref> 指定远端项目（旧版 --project-ref 已移除）
# --yes 用于跳过 hosted changes 的交互确认，便于一次跑完
echo "[1/4] 设置 Edge Function Secrets ..."
supabase secrets set \
  ZHIPU_API_KEY="$ZHIPU_API_KEY" \
  JUHE_API_KEY="$JUHE_API_KEY" \
  --remote="$PROJECT_REF" --yes

# --use-api 走服务端打包，不需要本地 Docker（ARM64 Windows 打不开 Docker Desktop）
echo "[2/4] 部署 weather ..."
supabase functions deploy weather --remote="$PROJECT_REF" --use-api --yes

echo "[3/4] 部署 generate-pest-warning / generate-prescription ..."
supabase functions deploy generate-pest-warning --remote="$PROJECT_REF" --use-api --yes
supabase functions deploy generate-prescription --remote="$PROJECT_REF" --use-api --yes

echo "[4/4] 验证（天气函数应返回真实天气数据）..."
if [ -n "$ANON_KEY" ]; then
  RESP="$(curl -s --max-time 20 \
    "https://${PROJECT_REF}.supabase.co/functions/v1/weather?city=%E5%8C%97%E4%BA%AC" \
    -H "Authorization: Bearer ${ANON_KEY}" || true)"
  echo "$RESP" | head -c 500
  echo ""
  if echo "$RESP" | grep -q '"error_code":0'; then
    echo "[√] 天气函数已可用"
  else
    echo "[!] 天气函数已部署，但返回异常（常见原因：JUHE_API_KEY 无效 / 未实名 / 额度用尽）"
  fi
else
  echo "[!] 未找到 .env 中的 VITE_SUPABASE_ANON_KEY，跳过自动验证"
fi

echo ""
echo "=== 部署完成 ==="
echo "另两个函数需登录后在网页上验证："
echo "  · 作业处方页 /prescription"
echo "  · 病虫害预警页 /pest-control"
