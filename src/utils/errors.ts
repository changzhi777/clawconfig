/**
 * OpenClaw 配置错误基类
 */
export class ClawConfigError extends Error {
  constructor(message: string, public readonly code: string) {
    super(message);
    this.name = 'ClawConfigError';
  }
}

/**
 * 文件不存在错误
 */
export class FileNotFoundError extends ClawConfigError {
  constructor(filePath: string) {
    super(`文件不存在: ${filePath}`, 'FILE_NOT_FOUND');
    this.name = 'FileNotFoundError';
  }
}

/**
 * 目录不存在错误
 */
export class DirectoryNotFoundError extends ClawConfigError {
  constructor(dirPath: string) {
    super(`目录不存在: ${dirPath}`, 'DIR_NOT_FOUND');
    this.name = 'DirectoryNotFoundError';
  }
}

/**
 * 权限不足错误
 */
export class PermissionDeniedError extends ClawConfigError {
  constructor(targetPath: string, operation: string) {
    super(`权限不足，无法${operation}: ${targetPath}`, 'PERMISSION_DENIED');
    this.name = 'PermissionDeniedError';
  }
}

/**
 * 配置格式错误
 */
export class InvalidConfigError extends ClawConfigError {
  constructor(filePath: string, reason: string) {
    super(`配置文件格式错误: ${filePath} - ${reason}`, 'INVALID_CONFIG');
    this.name = 'InvalidConfigError';
  }
}

/**
 * Gateway 操作错误
 */
export class GatewayError extends ClawConfigError {
  constructor(operation: string, reason: string) {
    super(`Gateway ${operation}失败: ${reason}`, 'GATEWAY_ERROR');
    this.name = 'GatewayError';
  }
}

/**
 * 备份验证错误
 */
export class BackupValidationError extends ClawConfigError {
  constructor(backupPath: string, errors: string[]) {
    super(
      `备份验证失败: ${backupPath}\n${errors.map(e => `  - ${e}`).join('\n')}`,
      'BACKUP_VALIDATION_FAILED'
    );
    this.name = 'BackupValidationError';
  }
}
