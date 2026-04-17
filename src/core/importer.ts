import chalk from 'chalk';
import ora from 'ora';
import type { ImportOptions, BackupMetadata } from '../types/index.js';
import {
  getOpenClawPaths,
  ensureDirectory,
  pathExists
} from '../utils/paths.js';
import {
  validateBackupStructure,
  copyDirectory,
  safeCopyFile,
  readJsonFile,
  isGatewayRunning,
  stopGateway,
  startGateway,
  writeJsonFile
} from '../utils/files.js';
import { askOverwrite, askContinueWithWarning } from '../cli/questions.js';

/**
 * 处理文件/目录覆盖逻辑
 * @param sourcePath 源路径
 * @param targetPath 目标路径
 * @param overwriteConfig 是否覆盖配置
 * @param isDirectory 是否是目录
 * @returns 操作是否执行
 */
async function handleOverwrite(
  sourcePath: string,
  targetPath: string,
  overwriteConfig: boolean,
  isDirectory: boolean = false
): Promise<boolean> {
  if (!pathExists(sourcePath)) {
    return false;
  }

  if (pathExists(targetPath)) {
    if (overwriteConfig) {
      if (isDirectory) {
        await copyDirectory(sourcePath, targetPath);
      } else {
        await safeCopyFile(sourcePath, targetPath);
      }
      return true;
    } else {
      const shouldOverwrite = await askOverwrite(targetPath);
      if (shouldOverwrite) {
        if (isDirectory) {
          await copyDirectory(sourcePath, targetPath);
        } else {
          await safeCopyFile(sourcePath, targetPath);
        }
        return true;
      }
    }
  } else {
    if (isDirectory) {
      await ensureDirectory(targetPath);
      await copyDirectory(sourcePath, targetPath);
    } else {
      await safeCopyFile(sourcePath, targetPath);
    }
    return true;
  }

  return false;
}

/**
 * 导入 OpenClaw 配置
 * @param options 导入选项
 */
export async function importBackup(options: ImportOptions): Promise<void> {
  console.log(chalk.blue.bold('\n📥 开始导入 OpenClaw 配置...\n'));

  // 验证备份
  const spinner = ora('验证备份').start();
  const validation = await validateBackupStructure(options.backupPath);

  if (!validation.valid) {
    spinner.fail('备份验证失败');
    console.error(chalk.red('错误:'));
    validation.errors.forEach((error) => {
      console.error(chalk.red(`  - ${error}`));
    });
    throw new Error('备份验证失败');
  }

  if (validation.warnings.length > 0) {
    spinner.warn('备份验证完成，但有警告');
    console.warn(chalk.yellow('警告:'));
    validation.warnings.forEach((warning) => {
      console.warn(chalk.yellow(`  - ${warning}`));
    });

    const continueWithWarnings = await askContinueWithWarning('是否继续导入?');
    if (!continueWithWarnings) {
      throw new Error('用户取消操作');
    }
  } else {
    spinner.succeed('备份验证成功');
  }

  // 读取元数据
  spinner.start('读取元数据');
  let metadata: BackupMetadata;
  try {
    metadata = await readJsonFile<BackupMetadata>(`${options.backupPath}/metadata.json`);
    spinner.succeed('元数据读取成功');
  } catch (error) {
    spinner.fail(`读取元数据失败: ${error}`);
    throw error;
  }

  // 获取 OpenClaw 路径
  const paths = getOpenClawPaths();

  // 检查 Gateway 是否运行
  if (await isGatewayRunning()) {
    spinner.start('停止 OpenClaw Gateway');
    try {
      await stopGateway();
      spinner.succeed('Gateway 已停止');
    } catch (error) {
      spinner.fail(`停止 Gateway 失败: ${error}`);
      throw error;
    }
  }

  // 恢复配置文件
  spinner.start('恢复配置文件');
  try {
    const configFile = `${options.backupPath}/config.json`;
    const executed = await handleOverwrite(configFile, paths.configFile, options.overwriteConfig, false);

    if (executed) {
      spinner.succeed(options.overwriteConfig ? '配置文件已覆盖' : '配置文件恢复成功');
    } else {
      spinner.warn('备份中不包含配置文件');
    }
  } catch (error) {
    spinner.fail(`恢复配置文件失败: ${error}`);
    throw error;
  }

  // 恢复凭证目录
  if (metadata.includes.credentials) {
    spinner.start('恢复凭证目录');
    try {
      const credentialsDir = `${options.backupPath}/credentials`;
      const executed = await handleOverwrite(credentialsDir, paths.credentialsDir, options.overwriteConfig, true);

      if (executed) {
        spinner.succeed(options.overwriteConfig ? '凭证目录已覆盖' : '凭证目录恢复成功');
      } else {
        spinner.warn('备份中不包含凭证目录');
      }
    } catch (error) {
      spinner.fail(`恢复凭证目录失败: ${error}`);
      throw error;
    }
  } else {
    console.log(chalk.yellow('⚠️  备份不包含凭证'));
  }

  // 恢复工作空间
  if (metadata.includes.workspace) {
    spinner.start('恢复工作空间');
    try {
      const workspaceDir = `${options.backupPath}/workspace`;
      const executed = await handleOverwrite(workspaceDir, paths.workspaceDir, options.overwriteConfig, true);

      if (executed) {
        spinner.succeed(options.overwriteConfig ? '工作空间已覆盖' : '工作空间恢复成功');
      } else {
        spinner.warn('备份中不包含工作空间');
      }
    } catch (error) {
      spinner.fail(`恢复工作空间失败: ${error}`);
      throw error;
    }
  } else {
    console.log(chalk.yellow('⚠️  备份不包含工作空间'));
  }

  // 重启 Gateway
  if (options.restartGateway) {
    spinner.start('重启 OpenClaw Gateway');
    try {
      await startGateway();
      spinner.succeed('Gateway 已重启');
    } catch (error) {
      spinner.warn(`重启 Gateway 失败: ${error}`);
      console.log(chalk.yellow('请手动重启 Gateway: openclaw gateway run'));
    }
  }

  // 完成
  console.log(chalk.green.bold('\n✅ 导入完成!\n'));

  if (!metadata.includes.credentials) {
    console.log(chalk.yellow('⚠️  注意：备份不包含凭证，需要手动配置'));
  }

  if (!metadata.includes.workspace) {
    console.log(chalk.yellow('⚠️  注意：备份不包含工作空间'));
  }

  console.log();
}
