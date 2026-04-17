/**
 * 备份元数据
 */
export interface BackupMetadata {
  version: string;           // 工具版本
  openclawVersion?: string;  // OpenClaw 版本（如果能获取到）
  createdAt: string;         // ISO 8601 时间戳
  exportedAt: string;        // 导出时间
  hostname: string;          // 导出机器的主机名
  platform: string;          // 操作系统平台
  includes: {
    config: boolean;         // 是否包含配置
    credentials: boolean;    // 是否包含凭证
    workspace: boolean;      // 是否包含工作空间
  };
  stats: {
    configSize: number;      // 配置文件大小（字节）
    credentialsCount: number; // 凭证文件数量
    workspaceSize: number;   // 工作空间大小（字节）
    agentsCount?: number;    // Agent 数量
    sessionsCount?: number;  // 会话数量
  };
  checksums: {
    [key: string]: string;   // 各文件的 SHA256 校验和
  };
}

/**
 * 导出选项
 */
export interface ExportOptions {
  outputPath: string;        // 导出路径
  includeCredentials: boolean; // 是否包含凭证
  includeWorkspace: boolean;   // 是否包含工作空间
  force?: boolean;           // 是否强制覆盖
}

/**
 * 导入选项
 */
export interface ImportOptions {
  backupPath: string;        // 备份路径
  overwriteConfig: boolean;  // 是否覆盖现有配置
  restartGateway: boolean;   // 是否重启 Gateway
  skipValidation?: boolean;  // 是否跳过验证
}

/**
 * OpenClaw 路径配置
 */
export interface OpenClawPaths {
  configDir: string;         // 配置目录 (~/.openclaw)
  configFile: string;        // 配置文件路径
  credentialsDir: string;    // 凭证目录
  workspaceDir: string;      // 工作空间目录
  agentsDir: string;         // Agent 目录
  sessionsDir: string;       // 会话目录
}

/**
 * 备份结构
 */
export interface BackupStructure {
  metadata: BackupMetadata;
  config: Record<string, unknown>;
  credentials?: Buffer[];
  workspace?: {
    agents: Record<string, unknown>[];
    sessions: Record<string, unknown>[];
  };
}

/**
 * 验证结果
 */
export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Gateway 状态
 */
export interface GatewayStatus {
  running: boolean;
  pid?: number;
  port?: number;
}

/**
 * GitHub 选项
 */
export interface GitHubOptions {
  repoName: string;         // 仓库名称
  repoOwner?: string;       // 仓库所有者（默认为当前用户）
  isPrivate?: boolean;      // 是否为私有仓库
}

/**
 * 上传选项
 */
export interface UploadOptions extends GitHubOptions {
  includeCredentials: boolean;
  includeWorkspace: boolean;
  description?: string;     // 备份描述
  force?: boolean;          // 是否强制上传
}

/**
 * 下载选项
 */
export interface DownloadOptions extends GitHubOptions {
  tagName?: string;         // 指定下载的备份标签
  overwriteConfig: boolean;
  restartGateway: boolean;
}

/**
 * GitHub Release 信息
 */
export interface GitHubRelease {
  id: number;
  tagName: string;
  name: string;
  body: string;
  createdAt: string;
  publishedAt: string;
  author: {
    login: string;
  };
  assets: Array<{
    name: string;
    size: number;
    downloadCount: number;
    updatedAt: string;
  }>;
}
