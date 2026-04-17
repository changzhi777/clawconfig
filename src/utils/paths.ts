import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { existsSync } from 'fs';
import type { OpenClawPaths } from '../types/index.js';

/**
 * 获取 OpenClaw 配置目录
 * @returns 配置目录路径
 */
export function getOpenClawConfigDir(): string {
  const homeDir = os.homedir();
  return path.join(homeDir, '.openclaw');
}

/**
 * 获取 OpenClaw 配置文件路径
 * @returns 配置文件路径
 */
export function getOpenClawConfigFile(): string {
  return path.join(getOpenClawConfigDir(), 'config');
}

/**
 * 获取 OpenClaw 凭证目录
 * @returns 凭证目录路径
 */
export function getCredentialsDir(): string {
  return path.join(getOpenClawConfigDir(), 'credentials');
}

/**
 * 获取 OpenClaw 工作空间目录
 * @returns 工作空间目录路径
 */
export function getOpenClawWorkspaceDir(): string {
  // 首先尝试从配置文件中读取
  const configFile = getOpenClawConfigFile();
  if (existsSync(configFile)) {
    try {
      const configContent = fs.readFileSync(configFile, 'utf-8');

      // 尝试多种方式解析 workspace 配置

      // 方式1: 尝试 JSON 解析
      try {
        const config = JSON.parse(configContent);
        if (config.workspace) {
          return config.workspace.replace('~', os.homedir());
        }
      } catch {
        // JSON 解析失败，继续尝试其他方式
      }

      // 方式2: 尝试 JSON5 格式（带注释、尾随逗号等）
      try {
        // 移除注释后尝试解析
        const cleanedContent = configContent.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
        const config = JSON.parse(cleanedContent);
        if (config.workspace) {
          return config.workspace.replace('~', os.homedir());
        }
      } catch {
        // JSON5 解析失败，继续尝试正则
      }

      // 方式3: 使用正则表达式（作为最后的手段）
      const workspaceMatch = configContent.match(/workspace\s*[:=]\s*['"]([^'"]+)['"]/);
      if (workspaceMatch && workspaceMatch[1]) {
        return workspaceMatch[1].replace('~', os.homedir());
      }
    } catch {
      // 忽略解析错误，使用默认值
    }
  }

  // 默认值
  return path.join(os.homedir(), 'openclaw-workspace');
}

/**
 * 获取 Agent 目录
 * @returns Agent 目录路径
 */
export function getAgentsDir(): string {
  return path.join(getOpenClawWorkspaceDir(), 'agents');
}

/**
 * 获取会话目录
 * @returns 会话目录路径
 */
export function getSessionsDir(): string {
  return path.join(getOpenClawWorkspaceDir(), 'sessions');
}

/**
 * 获取完整的 OpenClaw 路径配置
 * @returns OpenClaw 路径配置对象
 */
export function getOpenClawPaths(): OpenClawPaths {
  return {
    configDir: getOpenClawConfigDir(),
    configFile: getOpenClawConfigFile(),
    credentialsDir: getCredentialsDir(),
    workspaceDir: getOpenClawWorkspaceDir(),
    agentsDir: getAgentsDir(),
    sessionsDir: getSessionsDir(),
  };
}

/**
 * 解析备份路径
 * @param userInput 用户输入的路径
 * @returns 解析后的绝对路径
 */
export function resolveBackupPath(userInput: string): string {
  if (!userInput) {
    // 使用默认路径：clawconfig-backup-YYYY-MM-DD
    const date = new Date().toISOString().split('T')[0];
    return path.join(process.cwd(), `clawconfig-backup-${date}`);
  }

  // 处理 ~ 开头的路径
  if (userInput.startsWith('~')) {
    return path.join(os.homedir(), userInput.slice(1));
  }

  // 处理相对路径
  if (!path.isAbsolute(userInput)) {
    return path.join(process.cwd(), userInput);
  }

  return userInput;
}

/**
 * 确保目录存在，不存在则创建
 * @param dirPath 目录路径
 */
export async function ensureDirectory(dirPath: string): Promise<void> {
  try {
    await fs.promises.mkdir(dirPath, { recursive: true });
  } catch (error) {
    throw new Error(`无法创建目录 ${dirPath}: ${error}`);
  }
}

/**
 * 检查路径是否存在
 * @param filePath 文件路径
 * @returns 是否存在
 */
export function pathExists(filePath: string): boolean {
  return existsSync(filePath);
}

/**
 * 获取文件或目录的大小（字节）
 * @param targetPath 文件或目录路径
 * @returns 大小（字节）
 */
export async function getPathSize(targetPath: string): Promise<number> {
  try {
    const stats = await fs.promises.stat(targetPath);
    if (stats.isFile()) {
      return stats.size;
    }
    if (stats.isDirectory()) {
      let totalSize = 0;
      const files = await fs.promises.readdir(targetPath, { recursive: true });
      for (const file of files) {
        const fullPath = path.join(targetPath, file);
        try {
          const fileStats = await fs.promises.stat(fullPath);
          if (fileStats.isFile()) {
            totalSize += fileStats.size;
          }
        } catch {
          // 忽略无法访问的文件
        }
      }
      return totalSize;
    }
  } catch {
    // 忽略错误
  }
  return 0;
}
