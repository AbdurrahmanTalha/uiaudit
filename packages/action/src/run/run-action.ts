import { resolve } from 'node:path';
import { formatResult, lintTargets, writeTextFile } from '@uiaudit/cli';
import type { ILintTargetsOptions, ILintTargetsResult } from '@uiaudit/cli';
import {
  ANNOTATIONS_FORMAT,
  OUTPUT_ERRORS,
  OUTPUT_EXIT_CODE,
  OUTPUT_SARIF_FILE,
  OUTPUT_WARNINGS,
  SARIF_FORMAT,
  SUMMARY_FORMAT,
} from '../constants/index.js';
import { appendStepSummary, postPullRequestComment, pullRequestTarget, setOutputs } from '../github/index.js';
import { readActionInputs } from '../inputs/index.js';
import type { IActionEnv, IActionOutcome, TActionInputs } from '../types/index.js';

const lintOptionsFor = (inputs: TActionInputs, cwd: string): ILintTargetsOptions => ({
  cwd,
  targets: inputs.targets,
  ...(inputs.config ? { configPath: inputs.config } : {}),
  ...(inputs.maxWarnings !== undefined ? { maxWarnings: inputs.maxWarnings } : {}),
  ...(inputs.baseline ? { baselinePath: inputs.baseline } : {}),
  ...(inputs.ai !== undefined ? { ai: inputs.ai } : {}),
});

const render = (run: ILintTargetsResult, format: string, cwd: string): Promise<string> =>
  formatResult(run.result, format, run.runConfig.plugins, { cwd, color: false });

const countAnnotations = (text: string): number => text.split('\n').filter((line) => line.startsWith('::')).length;

const maybeComment = async (inputs: TActionInputs, actionEnv: IActionEnv, markdown: string): Promise<boolean> => {
  if (!inputs.comment) return false;
  const target = await pullRequestTarget(actionEnv.env, inputs.githubToken);
  if (!target) return false;
  return postPullRequestComment(target, markdown, actionEnv.fetch ?? fetch);
};

export const runAction = async (actionEnv: IActionEnv): Promise<IActionOutcome> => {
  const inputs = readActionInputs(actionEnv.env);
  const cwd = resolve(actionEnv.cwd, inputs.workingDirectory ?? '.');
  const run = await lintTargets(lintOptionsFor(inputs, cwd));
  const markdown = await render(run, SUMMARY_FORMAT, cwd);
  const sarifPath = resolve(cwd, inputs.sarifFile);
  await writeTextFile(sarifPath, await render(run, SARIF_FORMAT, cwd));
  const annotations = await render(run, ANNOTATIONS_FORMAT, cwd);
  if (annotations.length > 0) actionEnv.stdout(annotations.endsWith('\n') ? annotations : `${annotations}\n`);
  const summaryWritten = await appendStepSummary(actionEnv.env, markdown);
  const commentPosted = await maybeComment(inputs, actionEnv, markdown);
  await setOutputs(actionEnv.env, {
    [OUTPUT_EXIT_CODE]: run.exitCode,
    [OUTPUT_ERRORS]: run.result.summary.errors,
    [OUTPUT_WARNINGS]: run.result.summary.warnings,
    [OUTPUT_SARIF_FILE]: sarifPath,
  });
  const stepExitCode = run.exitCode === 1 && !inputs.failOnIssues ? 0 : run.exitCode;
  return { exitCode: run.exitCode, stepExitCode, sarifPath, summaryWritten, annotations: countAnnotations(annotations), commentPosted };
};
