#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { exportBackup } from './core/exporter.js';
import { importBackup } from './core/importer.js';
import { uploadBackup } from './core/uploader.js';
import { downloadBackup, listBackups } from './core/downloader.js';
import { askExportQuestions, askImportQuestions } from './cli/questions.js';

const program = new Command();

// CLI 信息
program
  .name('clawconfig')
  .description('OpenClaw 配置备份与迁移工具')
  .version('1.0.0');

// 导出命令
program
  .command('--export')
  .description('导出 OpenClaw 配置到备份目录')
  .action(async () => {
    try {
      const options = await askExportQuestions();
      await exportBackup(options);
    } catch (error) {
      if (error instanceof Error) {
        console.error(chalk.red(`\n❌ 导出失败: ${error.message}\n`));
      } else {
        console.error(chalk.red('\n❌ 导出失败\n'));
      }
      process.exit(1);
    }
  });

// 导入命令
program
  .command('--import')
  .description('从备份目录导入 OpenClaw 配置')
  .action(async () => {
    try {
      const options = await askImportQuestions();
      await importBackup(options);
    } catch (error) {
      if (error instanceof Error) {
        console.error(chalk.red(`\n❌ 导入失败: ${error.message}\n`));
      } else {
        console.error(chalk.red('\n❌ 导入失败\n'));
      }
      process.exit(1);
    }
  });

// 上传命令
program
  .command('--upload')
  .description('备份并上传到 GitHub')
  .action(async () => {
    try {
      const inquirer = await import('inquirer');
      const answers = await inquirer.default.prompt([
        {
          type: 'input',
          name: 'repoName',
          message: 'GitHub 仓库名称:',
          default: 'clawconfig-backups',
        },
        {
          type: 'confirm',
          name: 'includeCredentials',
          message: '是否包含敏感信息（API tokens、credentials）?',
          default: true,
        },
        {
          type: 'confirm',
          name: 'includeWorkspace',
          message: '是否包含工作空间（Agent 记忆、聊天记录）?',
          default: true,
        },
        {
          type: 'input',
          name: 'description',
          message: '备份描述（可选）:',
          default: '',
        },
        {
          type: 'confirm',
          name: 'confirm',
          message: '确认开始上传?',
          default: true,
        },
      ]);

      if (!answers.confirm) {
        throw new Error('用户取消操作');
      }

      const options = {
        repoName: answers.repoName,
        isPrivate: true,
        includeCredentials: answers.includeCredentials,
        includeWorkspace: answers.includeWorkspace,
        description: answers.description || undefined,
      };

      await uploadBackup(options);
    } catch (error) {
      if (error instanceof Error) {
        console.error(chalk.red(`\n❌ 上传失败: ${error.message}\n`));
      } else {
        console.error(chalk.red('\n❌ 上传失败\n'));
      }
      process.exit(1);
    }
  });

// 下载命令
program
  .command('--download')
  .description('从 GitHub 下载并恢复备份')
  .action(async () => {
    try {
      const inquirer = await import('inquirer');
      const answers = await inquirer.default.prompt([
        {
          type: 'input',
          name: 'repoName',
          message: 'GitHub 仓库名称:',
          default: 'clawconfig-backups',
        },
        {
          type: 'confirm',
          name: 'overwriteConfig',
          message: '如果配置已存在，是否覆盖?',
          default: true,
        },
        {
          type: 'confirm',
          name: 'restartGateway',
          message: '导入完成后是否重启 OpenClaw Gateway?',
          default: true,
        },
        {
          type: 'confirm',
          name: 'confirm',
          message: '确认开始下载?',
          default: true,
        },
      ]);

      if (!answers.confirm) {
        throw new Error('用户取消操作');
      }

      const options = {
        repoName: answers.repoName,
        overwriteConfig: answers.overwriteConfig,
        restartGateway: answers.restartGateway,
      };

      await downloadBackup(options);
    } catch (error) {
      if (error instanceof Error) {
        console.error(chalk.red(`\n❌ 下载失败: ${error.message}\n`));
      } else {
        console.error(chalk.red('\n❌ 下载失败\n'));
      }
      process.exit(1);
    }
  });

// 列表命令
program
  .command('--list')
  .description('列出 GitHub 上的可用备份')
  .action(async () => {
    try {
      await listBackups(undefined, 'clawconfig-backups');
    } catch (error) {
      if (error instanceof Error) {
        console.error(chalk.red(`\n❌ 列出备份失败: ${error.message}\n`));
      } else {
        console.error(chalk.red('\n❌ 列出备份失败\n'));
      }
      process.exit(1);
    }
  });

// 解析命令行参数
program.parse(process.argv);

// 如果没有提供参数，显示帮助信息
if (!process.argv.slice(2).length) {
  program.outputHelp();
}
