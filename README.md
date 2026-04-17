# clawconfig

OpenClaw 配置备份与迁移工具 - 支持 GitHub 云端同步

## 功能

### 本地备份
- ✅ 导出 OpenClaw 完整配置（配置、凭证、工作空间）
- ✅ 导入配置并恢复到 OpenClaw
- ✅ 问答式交互（一次一个问题）
- ✅ 支持跨平台迁移（Mac、Windows、Linux）
- ✅ 自动验证备份完整性
- ✅ 自动停止/重启 Gateway

### GitHub 云端同步 🆕
- ✅ 备份并上传到 GitHub Releases
- ✅ 从 GitHub 下载并恢复备份
- ✅ 列出云端可用备份
- ✅ 一键自动化脚本
- ✅ 版本管理

## 安装

### 前置要求

1. **Node.js 18+**
2. **GitHub CLI**（用于云端同步）
   ```bash
   brew install gh   # macOS
   gh auth login     # 登录 GitHub
   ```

### 安装工具

```bash
# 克隆项目
git clone <your-repo-url>
cd clawconfig

# 安装依赖
pnpm install

# 编译
pnpm build

# 全局安装
pnpm install -g .

# 或使用 npm
npm install -g .
```

## 使用方法

### 本地备份

#### 导出配置

```bash
clawconfig --export
```

交互式问答：
1. 导出路径（留空使用默认路径 `./clawconfig-backup-YYYY-MM-DD`）
2. 是否包含敏感信息（API tokens、credentials）
3. 是否包含工作空间（Agent 记忆、聊天记录）
4. 确认开始导出

#### 导入配置

```bash
clawconfig --import
```

交互式问答：
1. 备份路径
2. 如果配置已存在，是否覆盖
3. 导入完成后是否重启 OpenClaw Gateway
4. 确认开始导入

### GitHub 云端同步

#### 上传备份到 GitHub

```bash
clawconfig --upload
```

交互式问答：
1. GitHub 仓库名称（默认：clawconfig-backups）
2. 是否包含敏感信息
3. 是否包含工作空间
4. 备份描述（可选）
5. 确认上传

**备份命名**：`{hostname}-{YYYYMMDD}-{HHMMSS}.tar.gz`

#### 下载并恢复备份

```bash
clawconfig --download
```

交互式问答：
1. GitHub 仓库名称
2. 选择要下载的备份
3. 是否覆盖现有配置
4. 是否重启 Gateway
5. 确认下载

#### 列出可用备份

```bash
clawconfig --list
```

显示所有云端备份的列表。

### 自动化脚本

```bash
# 一键备份上传
./scripts/backup-and-upload.sh

# 一键下载恢复
./scripts/download-and-restore.sh
```

## 使用场景

### 跨平台迁移

```bash
# 在旧机器上
clawconfig --upload

# 在新机器上
clawconfig --download
```

### 同系统重装

```bash
# 重装前
clawconfig --upload

# 重装后
clawconfig --download
```

### 版本升级前备份

```bash
# 升级前
clawconfig --upload

# 升级 OpenClaw
pnpm install -g openclaw@latest

# 如果有问题，恢复
clawconfig --download
```

### 多机器同步

在不同机器之间同步 OpenClaw 配置：
```bash
# 机器 A
clawconfig --upload

# 机器 B
clawconfig --download
```

## 备份结构

### 本地备份

```
clawconfig-backup-YYYY-MM-DD/
├── config.json           # OpenClaw 配置
├── credentials/          # API tokens 等
├── workspace/            # 工作空间
│   ├── agents/          # Agent 记忆
│   └── sessions/        # 聊天记录
└── metadata.json        # 版本、时间戳、校验和
```

### GitHub 云端备份

```
your-username/clawconfig-backups (私有仓库)
└── releases/
    └── tags/
        └── macbook-pro-20260417-223517/
            ├── backup.tar.gz
            └── metadata.json
```

## 注意事项

- ⚠️ 导出的备份包含敏感信息（API tokens），请妥善保管
- ⚠️ 建议使用私有仓库存储备份
- ⚠️ 导入时会停止 Gateway，确保没有正在进行的重要对话
- ⚠️ 建议在导入前先备份当前配置
- ⚠️ 跨平台迁移时注意路径差异

## GitHub 设置

### 首次使用

1. **安装 GitHub CLI**
   ```bash
   brew install gh   # macOS
   ```

2. **登录 GitHub**
   ```bash
   gh auth login
   ```

3. **创建备份仓库**（可选）
   ```bash
   # 工具会自动创建，也可以手动创建
   gh repo create clawconfig-backups --private
   ```

### 仓库设置

建议设置：
- **可见性**：私有（Private）
- **描述**：OpenClaw 配置备份仓库
- **自动初始化**：不需要

## 技术细节

- **纯文件系统操作**：不依赖 Gateway API
- **GitHub Releases**：利用 GitHub 的版本管理功能
- **压缩存储**：tar.gz 格式，节省空间
- **校验和验证**：SHA256 确保数据完整性
- **跨平台支持**：自动处理路径差异

## 故障排除

### GitHub CLI 未安装

```bash
❌ GitHub CLI 未安装
```

**解决**：
```bash
brew install gh
```

### 未登录 GitHub

```bash
❌ 未登录 GitHub
```

**解决**：
```bash
gh auth login
```

### 仓库创建失败

**解决**：手动在 GitHub 创建私有仓库 `clawconfig-backups`

### 上传失败

**检查**：
- 网络连接
- GitHub 仓库权限
- 文件大小（GitHub 限制：单文件 < 2GB）

## 开发

```bash
# 安装依赖
pnpm install

# 开发模式
pnpm dev --export

# 编译
pnpm build

# 类型检查
pnpm typecheck
```

## License

MIT
