#!/bin/bash
# 一键备份并上传到 GitHub
set -e

echo "🚀 开始备份并上传 OpenClaw 配置..."

# 检查 clawconfig 是否安装
if ! command -v clawconfig &> /dev/null; then
    echo "❌ clawconfig 未安装"
    echo "请先安装: pnpm install -g ."
    exit 1
fi

# 执行上传
clawconfig --upload

echo "✅ 备份上传完成!"
