import type { IIssue, ILintResult } from '@uiaudit/core';
import type { IMcpIssue, IMcpLintOutput } from '../types/index.js';

export const toMcpIssue = (issue: IIssue): IMcpIssue => ({
  ruleId: issue.ruleId,
  severity: issue.severity,
  message: issue.message,
  why: issue.why,
  pageId: issue.location.pageId,
  url: issue.location.url,
  viewport: issue.location.viewport,
  ...(issue.location.file ? { file: issue.location.file } : {}),
  selectors: issue.location.selectors,
  pages: issue.location.pages,
  ...(issue.flow ? { flow: issue.flow } : {}),
  ...(issue.fix ? { fix: issue.fix } : {}),
  ...(issue.rewrite ? { rewrite: issue.rewrite } : {}),
  fingerprint: issue.fingerprint,
});

export const toMcpLintOutput = (result: ILintResult, exitCode: number): IMcpLintOutput => ({
  exitCode,
  summary: result.summary,
  issues: result.issues.map(toMcpIssue),
  notices: result.notices,
});
