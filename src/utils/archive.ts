import * as tar from 'tar';
import { createReadStream, createWriteStream } from 'node:fs';
import { promisify } from 'node:util';
import { pipeline } from 'node:stream';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { glob } from 'glob';

const streamPipeline = promisify(pipeline);

/**
 * 创建备份压缩包
 * @param sourceDir 源目录
 * @param outputFile 输出文件路径
 */
export async function createBackupArchive(sourceDir: string, outputFile: string): Promise<void> {
  await mkdir(path.dirname(outputFile), { recursive: true });

  return tar.c(
    {
      gzip: true,
      file: outputFile,
      cwd: path.dirname(sourceDir),
    },
    [path.basename(sourceDir)]
  );
}

/**
 * 解压备份压缩包
 * @param archiveFile 压缩包文件路径
 * @param outputDir 输出目录
 */
export async function extractBackupArchive(archiveFile: string, outputDir: string): Promise<void> {
  await mkdir(outputDir, { recursive: true });

  return tar.x({
    gzip: true,
    file: archiveFile,
    cwd: outputDir,
  });
}

/**
 * 获取压缩包大小（字节）
 * @param filePath 文件路径
 * @returns 文件大小
 */
export async function getArchiveSize(filePath: string): Promise<number> {
  const { stat } = await import('node:fs/promises');
  try {
    const stats = await stat(filePath);
    return stats.size;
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

/**
 * 生成备份文件名
 * @param hostname 主机名
 * @returns 备份文件名
 */
export function generateBackupFilename(hostname?: string): string {
  const host = hostname || os.hostname();
  const now = new Date();
  const date = now.toISOString().replace(/[-:]/g, '').split('T')[0]; // YYYYMMDD
  const time = now.toTimeString().split(' ')[0].replace(/:/g, ''); // HHMMSS

  return `${host}-${date}-${time}.tar.gz`;
}

/**
 * 生成 Release 标签名
 * @param hostname 主机名
 * @returns 标签名
 */
export function generateReleaseTag(hostname?: string): string {
  const host = hostname || os.hostname();
  const now = new Date();
  const timestamp = now.getTime(); // Unix timestamp

  return `${host}-${timestamp}`;
}

/**
 * 创建临时目录
 * @returns 临时目录路径
 */
export async function createTempDir(): Promise<string> {
  const tmpDir = `/tmp/clawconfig-${Date.now()}`;
  await mkdir(tmpDir, { recursive: true });
  return tmpDir;
}

/**
 * 清理临时目录
 * @param tempDir 临时目录路径
 */
export async function cleanupTempDir(tempDir: string): Promise<void> {
  const { rm } = await import('node:fs/promises');
  try {
    await rm(tempDir, { recursive: true, force: true });
  } catch {
    // 忽略清理错误
  }
}

/**
 * 查找备份目录
 * @param searchDir 搜索目录
 * @returns 备份目录路径
 */
export async function findBackupDir(searchDir: string): Promise<string | null> {
  const pattern = path.join(searchDir, 'clawconfig-backup-*');
  const matches = await glob(pattern);

  if (matches.length === 0) {
    return null;
  }

  // 返回最新的备份目录
  matches.sort();
  return matches[matches.length - 1];
}
