import type { ILintResult } from '@uiaudit/core';
import { AUDIT_STATUS_LABELS } from '../constants/index';
import type { IAuditSummary, TAuditStatus } from '../types/index';

export const auditStatusOf = (result: ILintResult, maxWarnings?: number): TAuditStatus => {
  if (result.summary.errors > 0) {
    return 'fail';
  }

  if (maxWarnings !== undefined && result.summary.warnings > maxWarnings) {
    return 'fail';
  }

  return result.summary.warnings > 0 ? 'warn' : 'pass';
};

export const summarizeAudit = (result: ILintResult, totalPages: number, maxWarnings?: number): IAuditSummary => ({
  status: auditStatusOf(result, maxWarnings),
  changedPages: [...new Set(result.pages.map((page) => page.pageId))],
  totalPages,
  errors: result.summary.errors,
  warnings: result.summary.warnings,
});

export const renderAuditSummary = (summary: IAuditSummary): string =>
  `audit: ${AUDIT_STATUS_LABELS[summary.status]} · ${summary.changedPages.length} changed of ${summary.totalPages} page(s) · ${summary.errors} error(s), ${summary.warnings} warning(s)\n`;
