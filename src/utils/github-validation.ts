import chalk from 'chalk';
import ora, { Ora } from 'ora';
import {
  checkGitHubCLI,
  checkGitHubAuth,
  getGitHubUsername
} from './github.js';

/**
 * 验证 GitHub 环境
 * @returns 验证结果和用户名
 */
export async function validateGitHubEnvironment(): Promise<{
  username: string;
  spinner: Ora;
}> {
  const spinner = ora('检查 GitHub 环境').start();

  // 检查 GitHub CLI
  const hasGitHubCLI = await checkGitHubCLI();
  if (!hasGitHubCLI) {
    spinner.fail('GitHub CLI 未安装');
    console.error(chalk.red('\n❌ 请先安装 GitHub CLI:'));
    console.error(chalk.gray('  brew install gh   # macOS'));
    console.error(chalk.gray('  或访问: https://cli.github.com/\n'));
    throw new Error('GitHub CLI 未安装');
  }

  // 检查认证状态
  const isAuthenticated = await checkGitHubAuth();
  if (!isAuthenticated) {
    spinner.fail('未登录 GitHub');
    console.error(chalk.red('\n❌ 请先登录 GitHub:'));
    console.error(chalk.gray('  gh auth login\n'));
    throw new Error('未登录 GitHub');
  }

  // 获取用户名
  try {
    const username = await getGitHubUsername();
    spinner.succeed(`GitHub 环境: ${username}`);
    return { username, spinner };
  } catch (error) {
    spinner.fail(`获取用户名失败: ${error}`);
    throw error;
  }
}

/**
 * 验证或创建仓库
 * @param repoOwner 仓库所有者
 * @param repoName 仓库名称
 * @param isPrivate 是否私有
 * @returns 仓库完整名称
 */
export async function validateOrCreateRepo(
  repoOwner: string,
  repoName: string,
  isPrivate: boolean = true
): Promise<string> {
  const { checkRepoExists, createGitHubRepo } = await import('./github.js');
  const spinner = ora(`检查仓库 ${repoOwner}/${repoName}`).start();

  try {
    const repoExists = await checkRepoExists(repoOwner, repoName);

    if (!repoExists) {
      spinner.info(`仓库不存在，准备创建 ${repoOwner}/${repoName}`);
      await createGitHubRepo(repoName, isPrivate);
      spinner.succeed(`仓库创建成功: ${repoOwner}/${repoName}`);
    } else {
      spinner.succeed(`仓库已存在: ${repoOwner}/${repoName}`);
    }

    return `${repoOwner}/${repoName}`;
  } catch (error) {
    spinner.fail(`仓库操作失败: ${error}`);
    throw error;
  }
}
