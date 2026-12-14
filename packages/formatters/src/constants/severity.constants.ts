import type { TSeverity } from '@uiaudit/core';
import type { TGithubCommand, TSarifLevel } from '../types/index';

export const SEVERITY_ORDER: readonly TSeverity[] = ['error', 'warning', 'info'];

export const SEVERITY_RANK: Record<TSeverity, number> = { error: 0, warning: 1, info: 2 };

export const SEVERITY_SINGULAR: Record<TSeverity, string> = { error: 'error', warning: 'warning', info: 'info' };

export const SEVERITY_PLURAL: Record<TSeverity, string> = { error: 'errors', warning: 'warnings', info: 'infos' };

export const SEVERITY_HEADINGS: Record<TSeverity, string> = { error: 'Errors', warning: 'Warnings', info: 'Info' };

export const SARIF_LEVEL_BY_SEVERITY: Record<TSeverity, TSarifLevel> = {
  error: 'error',
  warning: 'warning',
  info: 'note',
};

export const GITHUB_COMMAND_BY_SEVERITY: Record<TSeverity, TGithubCommand> = {
  error: 'error',
  warning: 'warning',
  info: 'notice',
};
