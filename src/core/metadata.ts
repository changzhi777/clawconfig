import os from 'node:os';
import type { BackupMetadata } from '../types/index.js';
import { getPathSize } from '../utils/paths.js';
import { countFiles } from '../utils/files.js';

/**
 * 生成备份元数据
 * @param backupPath 备份路径
 * @param includeCredentials 是否包含凭证
 * @param includeWorkspace 是否包含工作空间
 * @returns 备份元数据
 */
export async function generateMetadata(
  backupPath: string,
  includeCredentials: boolean,
  includeWorkspace: boolean
): Promise<BackupMetadata> {
  const metadata: BackupMetadata = {
    version: '1.0.0',
    createdAt: new Date().toISOString(),
    exportedAt: new Date().toISOString(),
    hostname: os.hostname(),
    platform: os.platform(),
    includes: {
      config: true,
      credentials: includeCredentials,
      workspace: includeWorkspace,
    },
    stats: {
      configSize: 0,
      credentialsCount: 0,
      workspaceSize: 0,
    },
    checksums: {},
  };

  // 计算配置文件大小
  try {
    metadata.stats.configSize = await getPathSize(`${backupPath}/config.json`);
    // TODO: 生成 config.json 的校验和
  } catch {
    // 忽略错误
  }

  // 计算凭证统计
  if (includeCredentials) {
    try {
      metadata.stats.credentialsCount = await countFiles(`${backupPath}/credentials`);
    } catch {
      // 忽略错误
    }
  }

  // 计算工作空间统计
  if (includeWorkspace) {
    try {
      metadata.stats.workspaceSize = await getPathSize(`${backupPath}/workspace`);
      metadata.stats.agentsCount = await countFiles(`${backupPath}/workspace/agents`);
      metadata.stats.sessionsCount = await countFiles(`${backupPath}/workspace/sessions`);
    } catch {
      // 忽略错误
    }
  }

  return metadata;
}

/**
 * 保存元数据到文件
 * @param backupPath 备份路径
 * @param metadata 元数据
 */
export async function saveMetadata(backupPath: string, metadata: BackupMetadata): Promise<void> {
  const { writeJsonFile } = await import('../utils/files.js');
  await writeJsonFile(`${backupPath}/metadata.json`, metadata);
}

/**
 * 从备份中读取元数据
 * @param backupPath 备份路径
 * @returns 元数据
 */
export async function loadMetadata(backupPath: string): Promise<BackupMetadata> {
  const { readJsonFile } = await import('../utils/files.js');
  return await readJsonFile<BackupMetadata>(`${backupPath}/metadata.json`);
}
