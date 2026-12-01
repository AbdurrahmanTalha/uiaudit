import { computeExitCode } from '@uiaudit/core';
import type { IEngineRun } from '@uiaudit/core';
import { EXIT_RUN_FAILURE } from '../constants/index.js';

export const keepErrorsOnly = (run: IEngineRun): IEngineRun => {
  const issues = run.result.issues.filter((issue) => issue.severity === 'error');
  const summary = { ...run.result.summary, warnings: 0, infos: 0 };
  const exitCode = run.exitCode === EXIT_RUN_FAILURE ? run.exitCode : computeExitCode(issues);
  return { result: { ...run.result, issues, summary }, exitCode };
};
