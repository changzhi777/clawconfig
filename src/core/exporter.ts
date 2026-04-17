import chalk from 'chalk';
import ora from 'ora';
import type { ExportOptions } from '../types/index.js';
import {
  getOpenClawPaths,
  ensureDirectory,
  pathExists
} from '../utils/paths.js';
import {
  copyDirectory,
  safeCopyFile,
  generateChecksum,
  writeJsonFile
} from '../utils/files.js';
import { generateMetadata, saveMetadata } from './metadata.js';

/**
 * 导出 OpenClaw 配置
 * @param options 导出选项
 */
export async function exportBackup(options: ExportOptions): Promise<void> {
  console.log(chalk.blue.bold('\n📦 开始导出 OpenClaw 配置...\n'));

  // 获取 OpenClaw 路径
  const paths = getOpenClawPaths();

  // 验证 OpenClaw 配置是否存在
  if (!pathExists(paths.configFile)) {
    throw new Error(`OpenClaw 配置文件不存在: ${paths.configFile}`);
  }

  // 创建备份目录
  const spinner = ora('创建备份目录').start();
  try {
    await ensureDirectory(options.outputPath);
    spinner.succeed(`备份目录创建成功: ${options.outputPath}`);
  } catch (error) {
    spinner.fail(`创建备份目录失败: ${error}`);
    throw error;
  }

  // 复制配置文件
  spinner.start('复制配置文件');
  try {
    await safeCopyFile(paths.configFile, `${options.outputPath}/config.json`);
    spinner.succeed('配置文件复制成功');
  } catch (error) {
    spinner.fail(`复制配置文件失败: ${error}`);
    throw error;
  }

  // 并行复制凭证目录和工作空间（提高性能）
  if (options.includeCredentials || options.includeWorkspace) {
    spinner.start('复制数据目录');

    const copyTasks: Promise<{ name: string; success: boolean; error?: string }>[] = [];
    const results: { name: string; success: boolean; error?: string }[] = [];

    if (options.includeCredentials && pathExists(paths.credentialsDir)) {
      copyTasks.push(
        copyDirectory(paths.credentialsDir, `${options.outputPath}/credentials`)
          .then(() => ({ name: '凭证目录', success: true }))
          .catch((error) => ({ name: '凭证目录', success: false, error: String(error) }))
      );
    } else if (options.includeCredentials) {
      spinner.warn('凭证目录不存在，跳过');
    }

    if (options.includeWorkspace && pathExists(paths.workspaceDir)) {
      copyTasks.push(
        copyDirectory(paths.workspaceDir, `${options.outputPath}/workspace`)
          .then(() => ({ name: '工作空间', success: true }))
          .catch((error) => ({ name: '工作空间', success: false, error: String(error) }))
      );
    } else if (options.includeWorkspace) {
      spinner.warn('工作空间不存在，跳过');
    }

    if (copyTasks.length > 0) {
      const taskResults = await Promise.all(copyTasks);
      results.push(...taskResults);

      // 显示结果
      const allSuccess = results.every(r => r.success);
      if (allSuccess) {
        spinner.succeed('所有数据目录复制成功');
      } else {
        const failed = results.filter(r => !r.success);
        spinner.fail(`部分目录复制失败: ${failed.map(f => f.name).join(', ')}`);
        failed.forEach(f => console.error(chalk.red(`  ${f.name}: ${f.error}`)));
        throw new Error('部分目录复制失败');
      }
    } else {
      spinner.stop();
    }
  } else {
    console.log(chalk.yellow('⚠️  跳过凭证目录和工作空间'));
  }

  // 生成元数据
  spinner.start('生成元数据');
  try {
    const metadata = await generateMetadata(
      options.outputPath,
      options.includeCredentials,
      options.includeWorkspace
    );

    // 生成主要文件的校验和
    try {
      metadata.checksums['config.json'] = await generateChecksum(`${options.outputPath}/config.json`);
    } catch {
      // 忽略校验和生成错误
    }

    await saveMetadata(options.outputPath, metadata);
    spinner.succeed('元数据生成成功');
  } catch (error) {
    spinner.fail(`生成元数据失败: ${error}`);
    throw error;
  }

  // 完成
  console.log(chalk.green.bold('\n✅ 导出完成!\n'));
  console.log(chalk.gray(`备份路径: ${options.outputPath}`));

  if (!options.includeCredentials) {
    console.log(chalk.yellow('⚠️  注意：未包含敏感信息，需要手动迁移凭证'));
  }

  if (!options.includeWorkspace) {
    console.log(chalk.yellow('⚠️  注意：未包含工作空间，需要手动迁移 Agent 记忆和聊天记录'));
  }

  console.log();
}
