import inquirer from 'inquirer';
import type { ExportOptions, ImportOptions } from '../types/index.js';
import { resolveBackupPath } from '../utils/paths.js';

/**
 * 导出问答流程
 * @returns 用户选择的导出选项
 */
export async function askExportQuestions(): Promise<ExportOptions> {
  const answers = await inquirer.prompt([
    {
      type: 'input',
      name: 'outputPath',
      message: '导出路径（留空使用默认路径）:',
      default: '',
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
      type: 'confirm',
      name: 'confirm',
      message: '确认开始导出?',
      default: true,
    },
  ]);

  if (!answers.confirm) {
    throw new Error('用户取消操作');
  }

  return {
    outputPath: resolveBackupPath(answers.outputPath),
    includeCredentials: answers.includeCredentials,
    includeWorkspace: answers.includeWorkspace,
  };
}

/**
 * 导入问答流程
 * @returns 用户选择的导入选项
 */
export async function askImportQuestions(): Promise<ImportOptions> {
  const answers = await inquirer.prompt([
    {
      type: 'input',
      name: 'backupPath',
      message: '备份路径:',
      validate: (input: string) => {
        if (!input.trim()) {
          return '备份路径不能为空';
        }
        return true;
      },
    },
    {
      type: 'list',
      name: 'overwriteConfig',
      message: '如果配置已存在，是否覆盖?',
      choices: [
        { name: '询问（每次询问）', value: 'ask' },
        { name: '是（覆盖所有）', value: true },
        { name: '否（跳过已存在的文件）', value: false },
      ],
      default: 'ask',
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
      message: '确认开始导入?',
      default: true,
    },
  ]);

  if (!answers.confirm) {
    throw new Error('用户取消操作');
  }

  return {
    backupPath: answers.backupPath.trim(),
    overwriteConfig: answers.overwriteConfig === 'ask' ? false : answers.overwriteConfig as boolean,
    restartGateway: answers.restartGateway,
  };
}

/**
 * 询问是否覆盖文件
 * @param filePath 文件路径
 * @returns 是否覆盖
 */
export async function askOverwrite(filePath: string): Promise<boolean> {
  const answers = await inquirer.prompt([
    {
      type: 'confirm',
      name: 'overwrite',
      message: `文件 ${filePath} 已存在，是否覆盖?`,
      default: false,
    },
  ]);

  return answers.overwrite;
}

/**
 * 询问是否跳过警告继续
 * @param warning 警告信息
 * @returns 是否继续
 */
export async function askContinueWithWarning(warning: string): Promise<boolean> {
  const answers = await inquirer.prompt([
    {
      type: 'confirm',
      name: 'continue',
      message: `${warning}\n是否继续?`,
      default: false,
    },
  ]);

  return answers.continue;
}
