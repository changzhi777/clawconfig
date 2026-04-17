import chalk from 'chalk';
import ora from 'ora';
import path from 'node:path';
import type { DownloadOptions } from '../types/index.js';
import { validateGitHubEnvironment } from '../utils/github-validation.js';
import {
  listGitHubReleases,
  downloadFromGitHubRelease
} from '../utils/github.js';
import {
  extractBackupArchive,
  createTempDir,
  cleanupTempDir,
  findBackupDir
} from '../utils/archive.js';
import { importBackup } from './importer.js';
import inquirer from 'inquirer';

/**
 * 下载并恢复备份
 * @param options 下载选项
 */
export async function downloadBackup(options: DownloadOptions): Promise<void> {
  console.log(chalk.blue.bold('\n📥 开始从 GitHub 下载备份...\n'));

  const spinner = ora();

  // 验证 GitHub 环境
  const { username } = await validateGitHubEnvironment();

  // 确定仓库所有者
  const repoOwner = options.repoOwner || username;

  // 列出可用备份
  spinner.start('获取备份列表');
  let releases: any[];
  try {
    releases = await listGitHubReleases(repoOwner, options.repoName);

    if (releases.length === 0) {
      spinner.fail('没有找到可用备份');
      console.error(chalk.red('\n❌ 仓库中没有备份文件\n'));
      throw new Error('没有找到可用备份');
    }

    spinner.succeed(`找到 ${releases.length} 个备份`);
  } catch (error) {
    spinner.fail(`获取备份列表失败: ${error}`);
    throw error;
  }

  // 显示备份列表
  console.log(chalk.bold('\n📋 可用备份列表:\n'));
  const choices = releases.map((release, index) => {
    const date = new Date(release.publishedAt).toLocaleString('zh-CN', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });

    const asset = release.assets[0];
    const size = asset ? `${(asset.size / 1024 / 1024).toFixed(2)} MB` : 'N/A';

    return {
      name: `${index + 1}. ${release.name}`,
      value: release.tagName,
      short: `${release.name} (${size})`,
    };
  });

  // 如果没有指定 tag，让用户选择
  let selectedTag: string = options.tagName || '';
  if (!selectedTag) {
    const answers = await inquirer.prompt([
      {
        type: 'list',
        name: 'tagName',
        message: '选择要下载的备份:',
        choices,
      },
    ]);
    selectedTag = answers.tagName;
  } else {
    // 验证指定的 tag 是否存在
    const exists = releases.some(r => r.tagName === selectedTag);
    if (!exists) {
      throw new Error(`指定的备份不存在: ${selectedTag}`);
    }
  }

  // 创建临时目录
  spinner.start('准备下载目录');
  let tempDir: string;
  try {
    tempDir = await createTempDir();
    spinner.succeed(`下载目录: ${tempDir}`);
  } catch (error) {
    spinner.fail(`创建下载目录失败: ${error}`);
    throw error;
  }

  try {
    // 下载备份
    spinner.start('下载备份文件');
    let archivePath: string;
    try {
      const repoOwner = options.repoOwner || username || '';
      if (!repoOwner) {
        throw new Error('无法确定仓库所有者');
      }
      archivePath = await downloadFromGitHubRelease(
        repoOwner,
        options.repoName,
        selectedTag,
        tempDir
      );
      spinner.succeed('下载完成');
    } catch (error) {
      spinner.fail(`下载失败: ${error}`);
      throw error;
    }

    // 解压备份
    spinner.start('解压备份文件');
    try {
      await extractBackupArchive(archivePath, tempDir);
      spinner.succeed('解压完成');
    } catch (error) {
      spinner.fail(`解压失败: ${error}`);
      throw error;
    }

    // 查找备份目录
    spinner.start('查找备份目录');
    const backupDir = await findBackupDir(tempDir);
    if (!backupDir) {
      spinner.fail('未找到备份目录');
      throw new Error('未找到备份目录');
    }
    spinner.succeed(`备份目录: ${backupDir}`);

    // 导入备份
    const importOptions = {
      backupPath: backupDir,
      overwriteConfig: options.overwriteConfig,
      restartGateway: options.restartGateway,
    };

    await importBackup(importOptions);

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

/**
 * 列出可用备份
 * @param repoOwner 仓库所有者
 * @param repoName 仓库名称
 */
export async function listBackups(repoOwner: string | undefined, repoName: string): Promise<void> {
  const spinner = ora();

  // 验证 GitHub 环境
  const { username } = await validateGitHubEnvironment();

  // 确定仓库所有者
  const owner = repoOwner || username;

  // 列出备份
  spinner.start('获取备份列表');
  let releases: any[];
  try {
    releases = await listGitHubReleases(owner, repoName);

    if (releases.length === 0) {
      spinner.fail('没有找到可用备份');
      console.log(chalk.yellow('\n⚠️  仓库中没有备份文件\n'));
      return;
    }

    spinner.succeed(`找到 ${releases.length} 个备份`);
  } catch (error) {
    spinner.fail(`获取备份列表失败: ${error}`);
    throw error;
  }

  // 显示备份列表
  console.log(chalk.bold(`\n📋 ${repoOwner}/${repoName} 备份列表:\n`));

  releases.forEach((release, index) => {
    const date = new Date(release.publishedAt).toLocaleString('zh-CN', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });

    const asset = release.assets[0];
    const size = asset ? `${(asset.size / 1024 / 1024).toFixed(2)} MB` : 'N/A';
    const downloads = asset ? asset.downloadCount : 0;

    console.log(chalk.bold(`${index + 1}. ${release.name}`));
    console.log(chalk.gray(`   Tag: ${release.tagName}`));
    console.log(chalk.gray(`   大小: ${size}`));
    console.log(chalk.gray(`   下载次数: ${downloads}`));
    console.log(chalk.gray(`   时间: ${date}`));

    if (release.body) {
      const lines = release.body.split('\n').slice(0, 3);
      console.log(chalk.gray(`   描述: ${lines.join(' ')}...`));
    }

    console.log();
  });

  console.log(chalk.gray(`仓库地址: https://github.com/${owner}/${repoName}\n`));
}
