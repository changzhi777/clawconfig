import { execaCommand } from 'execa';
import type { GitHubOptions, GitHubRelease } from '../types/index.js';

/**
 * 检查 GitHub CLI 是否安装
 * @returns 是否安装
 */
export async function checkGitHubCLI(): Promise<boolean> {
  try {
    await execaCommand('gh --version', { shell: true });
    return true;
  } catch {
    return false;
  }
}

/**
 * 检查 GitHub 认证状态
 * @returns 是否已认证
 */
export async function checkGitHubAuth(): Promise<boolean> {
  try {
    const { stdout } = await execaCommand('gh auth status', { shell: true });
    return stdout.includes('Logged in');
  } catch {
    return false;
  }
}

/**
 * 获取当前 GitHub 用户名
 * @returns 用户名
 */
export async function getGitHubUsername(): Promise<string> {
  try {
    const { stdout } = await execaCommand('gh api user --jq .login', { shell: true });
    return stdout.trim();
  } catch {
    throw new Error('无法获取 GitHub 用户名，请确保已登录');
  }
}

/**
 * 创建 GitHub 仓库
 * @param repoName 仓库名称
 * @param isPrivate 是否私有
 * @returns 仓库 URL
 */
export async function createGitHubRepo(repoName: string, isPrivate: boolean = true): Promise<string> {
  try {
    const visibility = isPrivate ? 'private' : 'public';
    const { stdout } = await execaCommand(
      `gh repo create ${repoName} --${visibility} --description "OpenClaw 配置备份仓库" --source=. --remote=origin`,
      { shell: true }
    );
    return stdout;
  } catch (error) {
    throw new Error(`创建仓库失败: ${error}`);
  }
}

/**
 * 检查仓库是否存在
 * @param repoOwner 仓库所有者
 * @param repoName 仓库名称
 * @returns 是否存在
 */
export async function checkRepoExists(repoOwner: string, repoName: string): Promise<boolean> {
  try {
    await execaCommand(`gh repo view ${repoOwner}/${repoName}`, { shell: true });
    return true;
  } catch {
    return false;
  }
}

/**
 * 创建 GitHub Release 并上传文件
 * @param repoOwner 仓库所有者
 * @param repoName 仓库名称
 * @param tagName 标签名
 * @param title Release 标题
 * @param body Release 描述
 * @param filePath 文件路径
 * @returns Release URL
 */
export async function uploadToGitHubRelease(
  repoOwner: string,
  repoName: string,
  tagName: string,
  title: string,
  body: string,
  filePath: string
): Promise<string> {
  try {
    // 创建 Release
    await execaCommand(
      `gh release create ${tagName} --repo ${repoOwner}/${repoName} --title "${title}" --notes "${body}"`,
      { shell: true }
    );

    // 上传文件
    await execaCommand(
      `gh release upload ${tagName} ${filePath} --repo ${repoOwner}/${repoName} --clobber`,
      { shell: true }
    );

    return `https://github.com/${repoOwner}/${repoName}/releases/tag/${tagName}`;
  } catch (error) {
    throw new Error(`上传到 GitHub 失败: ${error}`);
  }
}

/**
 * 列出 GitHub Releases
 * @param repoOwner 仓库所有者
 * @param repoName 仓库名称
 * @returns Release 列表
 */
export async function listGitHubReleases(
  repoOwner: string,
  repoName: string
): Promise<GitHubRelease[]> {
  try {
    const { stdout } = await execaCommand(
      `gh api repos/${repoOwner}/${repoName}/releases --jq '.[] | {id, tagName: .tag_name, name: .name, body: .body, createdAt: .created_at, publishedAt: .published_at, author: {login: .author.login}, assets: [.assets[] | {name: .name, size: .size, downloadCount: .download_count, updatedAt: .updated_at}]}'`,
      { shell: true }
    );

    return JSON.parse(stdout) as GitHubRelease[];
  } catch (error) {
    throw new Error(`获取 Release 列表失败: ${error}`);
  }
}

/**
 * 下载 GitHub Release 文件
 * @param repoOwner 仓库所有者
 * @param repoName 仓库名称
 * @param tagName 标签名
 * @param outputDir 输出目录
 * @returns 下载的文件路径
 */
export async function downloadFromGitHubRelease(
  repoOwner: string,
  repoName: string,
  tagName: string,
  outputDir: string
): Promise<string> {
  try {
    const { stdout } = await execaCommand(
      `gh release download ${tagName} --repo ${repoOwner}/${repoName} --dir ${outputDir} --pattern '*.tar.gz'`,
      { shell: true }
    );

    // 解析下载的文件名
    const match = stdout.match(/Downloaded\s+(.+\.tar\.gz)/);
    if (match && match[1]) {
      return `${outputDir}/${match[1]}`;
    }

    // 如果无法从输出解析，返回第一个 tar.gz 文件
    throw new Error('无法确定下载的文件名');
  } catch (error) {
    throw new Error(`从 GitHub 下载失败: ${error}`);
  }
}

/**
 * 删除 GitHub Release
 * @param repoOwner 仓库所有者
 * @param repoName 仓库名称
 * @param tagName 标签名
 */
export async function deleteGitHubRelease(
  repoOwner: string,
  repoName: string,
  tagName: string
): Promise<void> {
  try {
    await execaCommand(
      `gh release delete ${tagName} --repo ${repoOwner}/${repoName} --yes`,
      { shell: true }
    );
  } catch (error) {
    throw new Error(`删除 Release 失败: ${error}`);
  }
}
