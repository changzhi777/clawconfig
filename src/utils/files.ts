import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { execaCommand } from 'execa';
import type { BackupMetadata, ValidationResult } from '../types/index.js';

/**
 * 计算文件的 SHA256 校验和
 * @param filePath 文件路径
 * @returns SHA256 哈希值
 */
export async function generateChecksum(filePath: string): Promise<string> {
  const content = await fs.readFile(filePath);
  return crypto.createHash('sha256').update(content).digest('hex');
}

/**
 * 递归复制目录
 * @param src 源目录
 * @param dest 目标目录
 */
export async function copyDirectory(src: string, dest: string): Promise<void> {
  await fs.mkdir(dest, { recursive: true });

  const entries = await fs.readdir(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      await copyDirectory(srcPath, destPath);
    } else if (entry.isFile()) {
      await fs.copyFile(srcPath, destPath);
    }
  }
}

/**
 * 验证备份结构的完整性
 * @param backupPath 备份路径
 * @returns 验证结果
 */
export async function validateBackupStructure(backupPath: string): Promise<ValidationResult> {
  const result: ValidationResult = {
    valid: true,
    errors: [],
    warnings: [],
  };

  // 检查备份目录是否存在
  if (!existsSync(backupPath)) {
    result.valid = false;
    result.errors.push(`备份目录不存在: ${backupPath}`);
    return result;
  }

  // 检查必需文件
  const metadataPath = path.join(backupPath, 'metadata.json');
  if (!existsSync(metadataPath)) {
    result.valid = false;
    result.errors.push('缺少 metadata.json 文件');
    return result;
  }

  // 验证 metadata.json 格式
  try {
    const metadataContent = await fs.readFile(metadataPath, 'utf-8');
    const metadata: BackupMetadata = JSON.parse(metadataContent);

    // 检查版本兼容性
    if (!metadata.version) {
      result.warnings.push('metadata.json 缺少版本信息');
    }

    // 验证校验和（如果存在）
    if (metadata.checksums) {
      for (const [file, expectedChecksum] of Object.entries(metadata.checksums)) {
        const filePath = path.join(backupPath, file);
        if (existsSync(filePath)) {
          const actualChecksum = await generateChecksum(filePath);
          if (actualChecksum !== expectedChecksum) {
            result.errors.push(`文件校验和不匹配: ${file}`);
            result.valid = false;
          }
        } else {
          result.warnings.push(`校验和文件不存在: ${file}`);
        }
      }
    }

    // 检查配置文件
    const configPath = path.join(backupPath, 'config.json');
    if (!existsSync(configPath)) {
      result.errors.push('缺少 config.json 文件');
      result.valid = false;
    }

    // 如果元数据声明包含凭证，检查凭证目录
    if (metadata.includes.credentials) {
      const credentialsPath = path.join(backupPath, 'credentials');
      if (!existsSync(credentialsPath)) {
        result.warnings.push('metadata.json 声明包含凭证，但凭证目录不存在');
      }
    }

    // 如果元数据声明包含工作空间，检查工作空间目录
    if (metadata.includes.workspace) {
      const workspacePath = path.join(backupPath, 'workspace');
      if (!existsSync(workspacePath)) {
        result.warnings.push('metadata.json 声明包含工作空间，但工作空间目录不存在');
      }
    }
  } catch (error) {
    result.valid = false;
    result.errors.push(`无法解析 metadata.json: ${error}`);
  }

  return result;
}

/**
 * 检查 OpenClaw Gateway 是否运行
 * @returns Gateway 状态
 */
export async function isGatewayRunning(): Promise<boolean> {
  try {
    // 检查默认端口 18789 是否被监听
    const { stdout } = await execaCommand('lsof -i :18789 -P -n -sTCP:LISTEN', {
      shell: true,
    });
    return stdout.trim().length > 0;
  } catch {
    // 命令执行失败，可能是因为没有监听端口
    return false;
  }
}

/**
 * 停止 OpenClaw Gateway
 */
export async function stopGateway(): Promise<void> {
  try {
    await execaCommand('openclaw gateway stop', { shell: true });
  } catch (error) {
    throw new Error(`无法停止 Gateway: ${error}`);
  }
}

/**
 * 启动 OpenClaw Gateway
 */
export async function startGateway(): Promise<void> {
  try {
    // 后台启动 Gateway
    await execaCommand('openclaw gateway run --detach', { shell: true });
  } catch (error) {
    throw new Error(`无法启动 Gateway: ${error}`);
  }
}

/**
 * 安全地复制文件，保留权限
 * @param src 源文件
 * @param dest 目标文件
 */
export async function safeCopyFile(src: string, dest: string): Promise<void> {
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.copyFile(src, dest);
}

/**
 * 读取 JSON 文件
 * @param filePath 文件路径
 * @returns 解析后的 JSON 对象
 */
export async function readJsonFile<T = unknown>(filePath: string): Promise<T> {
  const content = await fs.readFile(filePath, 'utf-8');
  return JSON.parse(content) as T;
}

/**
 * 写入 JSON 文件
 * @param filePath 文件路径
 * @param data JSON 数据
 * @param indent 缩进空格数
 */
export async function writeJsonFile(
  filePath: string,
  data: unknown,
  indent: number = 2
): Promise<void> {
  const content = JSON.stringify(data, null, indent);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, content, 'utf-8');
}

/**
 * 获取目录中的文件数量
 * @param dirPath 目录路径
 * @returns 文件数量
 */
export async function countFiles(dirPath: string): Promise<number> {
  try {
    const files = await fs.readdir(dirPath, { recursive: true });
    let count = 0;

    for (const file of files) {
      const fullPath = path.join(dirPath, file);
      try {
        const stats = await fs.stat(fullPath);
        if (stats.isFile()) {
          count++;
        }
      } catch {
        // 忽略无法访问的文件
      }
    }

    return count;
  } catch {
    return 0;
  }
}

/**
 * 格式化字节大小为可读字符串
 * @param bytes 字节数
 * @returns 格式化后的字符串
 */
export function formatBytes(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }

  return `${size.toFixed(2)} ${units[unitIndex]}`;
}
