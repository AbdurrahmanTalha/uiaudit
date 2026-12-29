import { AUTH_EXPIRED_RULE_ID, EXIT_RUN_FAILURE } from '../constants/index';
import type { IIssue, TExitCode } from '../types/index';

export const computeExitCode = (issues: readonly IIssue[], maxWarnings?: number): TExitCode => {
  if (issues.some((issue) => issue.ruleId === AUTH_EXPIRED_RULE_ID)) {
    return EXIT_RUN_FAILURE;
  }

  if (issues.some((issue) => issue.severity === 'error')) {
    return 1;
  }

  const warnings = issues.filter((issue) => issue.severity === 'warning').length;

  return maxWarnings !== undefined && warnings > maxWarnings ? 1 : 0;
};
