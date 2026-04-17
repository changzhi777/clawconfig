#!/bin/bash
# 一键下载并恢复备份
set -e

echo "🚀 开始从 GitHub 下载并恢复 OpenClaw 配置..."

# 检查 clawconfig 是否安装
if ! command -v clawconfig &> /dev/null; then
    echo "❌ clawconfig 未安装"
    echo "请先安装: pnpm install -g ."
    exit 1
fi

# 执行下载
clawconfig --download

echo "✅ 备份恢复完成!"
