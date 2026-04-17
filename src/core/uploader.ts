import chalk from 'chalk';
import ora from 'ora';
import os from 'node:os';
import type { UploadOptions } from '../types/index.js';
import { validateGitHubEnvironment, validateOrCreateRepo } from '../utils/github-validation.js';
import {
  uploadToGitHubRelease
} from '../utils/github.js';
import {
  createBackupArchive,
  generateBackupFilename,
  generateReleaseTag,
  createTempDir,
  cleanupTempDir,
  getArchiveSize,
  formatBytes
} from '../utils/archive.js';
import { exportBackup } from './exporter.js';

/**
 * 上传备份到 GitHub
 * @param options 上传选项
 */
export async function uploadBackup(options: UploadOptions): Promise<void> {
  console.log(chalk.blue.bold('\n📤 开始上传备份到 GitHub...\n'));

  const spinner = ora();

  // 验证 GitHub 环境
  const { username } = await validateGitHubEnvironment();

  // 验证或创建仓库
  const repoOwner = options.repoOwner || username;
  const fullRepoName = await validateOrCreateRepo(repoOwner, options.repoName, options.isPrivate);

  // 创建临时目录
  spinner.start('准备临时目录');
  let tempDir: string;
  try {
    tempDir = await createTempDir();
    spinner.succeed(`临时目录创建成功: ${tempDir}`);
  } catch (error) {
    spinner.fail(`创建临时目录失败: ${error}`);
    throw error;
  }

  try {
    // 导出配置到临时目录
    const exportOptions = {
      outputPath: `${tempDir}/clawconfig-backup`,
      includeCredentials: options.includeCredentials,
      includeWorkspace: options.includeWorkspace,
    };

    await exportBackup(exportOptions);

    // 创建压缩包
    spinner.start('创建压缩包');
    const archiveFilename = generateBackupFilename();
    const archivePath = `${tempDir}/${archiveFilename}`;

    try {
      await createBackupArchive(`${tempDir}/clawconfig-backup`, archivePath);
      const archiveSize = await getArchiveSize(archivePath);
      spinner.succeed(`压缩包创建成功: ${archiveFilename} (${formatBytes(archiveSize)})`);
    } catch (error) {
      spinner.fail(`创建压缩包失败: ${error}`);
      throw error;
    }

    // 生成 Release 信息
    const hostname = os.hostname();
    const tag = generateReleaseTag(hostname);
    const now = new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });

    const title = `${hostname} - ${now}`;
    const body = options.description || `OpenClaw 配置备份

- 主机名: ${hostname}
- 时间: ${now}
- 包含凭证: ${options.includeCredentials ? '是' : '否'}
- 包含工作空间: ${options.includeWorkspace ? '是' : '否'}
`;

    // 上传到 GitHub
    spinner.start('上传到 GitHub');
    try {
      const releaseUrl = await uploadToGitHubRelease(
        username,
        options.repoName,
        tag,
        title,
        body,
        archivePath
      );
      spinner.succeed('上传成功！');
    } catch (error) {
      spinner.fail(`上传失败: ${error}`);
      throw error;
    }

    // 完成
    console.log(chalk.green.bold('\n✅ 上传完成!\n'));
    console.log(chalk.gray(`仓库: https://github.com/${fullRepoName}`));
    console.log(chalk.gray(`Release: https://github.com/${fullRepoName}/releases/tag/${tag}`));
    console.log();

  } finally {
    // 清理临时文件
    spinner.start('清理临时文件');
    try {
      await cleanupTempDir(tempDir);
      spinner.succeed('临时文件已清理');
    } catch {
      spinner.warn('部分临时文件未能清理');
    }
  }
}
