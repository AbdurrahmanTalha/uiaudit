import { createCapturer } from '@uiaudit/capture';
import { lint, resolveTargetArgs } from '@uiaudit/core';
import type { IEngineRun, ILintOptions, ITarget } from '@uiaudit/core';
import { CLI_VERSION, INLINE_HTML_DEFAULT_NAME } from '../constants/index.js';
import type { IInlineHtmlFile, ILintTargetsOptions, ILintTargetsResult, IRunConfig } from '../types/index.js';
import { CliUsageError } from '../utils/index.js';
import { recordingCapturer } from './capturers.js';
import { formatResult } from './formatting.js';
import { writeInlineHtml } from './inline-html.js';
import { keepErrorsOnly } from './quiet.js';
import { resolveRunConfig } from './run-config.js';

const withProfile = (targets: ITarget[], profile: string | null | undefined): ITarget[] =>
  profile === undefined ? targets : targets.map((target) => ({ ...target, profile }));

const inlineTargets = async (inline: IInlineHtmlFile, options: ILintTargetsOptions): Promise<ITarget[]> => {
  const targets = await resolveTargetArgs([inline.path], options.cwd);
  const id = options.htmlName ?? INLINE_HTML_DEFAULT_NAME;
  return targets.map((target) => ({ ...target, id }));
};

const argumentTargets = async (options: ILintTargetsOptions, runConfig: IRunConfig): Promise<ITarget[] | undefined> => {
  const args = options.targets ?? [];
  if (args.length === 0) return undefined;
  const targets = await resolveTargetArgs(args, options.cwd, runConfig.config.baseUrl);
  if (targets.length === 0) throw new CliUsageError(`No pages matched: ${args.join(', ')}`);
  return targets;
};

const lintOptionsFor = (options: ILintTargetsOptions, runConfig: IRunConfig, targets: ITarget[] | undefined): Omit<ILintOptions, 'capturer'> => ({
  cwd: options.cwd,
  config: runConfig.config,
  version: CLI_VERSION,
  ...(targets ? { targets: withProfile(targets, options.profile) } : {}),
  ...(options.rules?.length ? { onlyRules: options.rules } : {}),
  ...(options.onlyPlugins?.length ? { onlyPlugins: options.onlyPlugins } : {}),
  ...(runConfig.zeroConfig ? { ai: false } : options.ai !== undefined ? { ai: options.ai } : {}),
  ...(options.baselinePath !== undefined ? { baselinePath: options.baselinePath } : {}),
  ...(options.outDir ? { outDir: options.outDir } : {}),
  ...(options.log ? { log: options.log } : {}),
});

const runLint = async (options: ILintTargetsOptions, runConfig: IRunConfig, targets: ITarget[] | undefined) => {
  const capturer = recordingCapturer(createCapturer(), options.selectPages);
  try {
    const run = await lint({ ...lintOptionsFor(options, runConfig, targets), capturer });
    return { run, snapshots: capturer.snapshots() };
  } finally {
    await capturer.close();
  }
};

const renderOutput = async (run: IEngineRun, options: ILintTargetsOptions, runConfig: IRunConfig): Promise<string | null> => {
  if (!options.format) return null;
  return formatResult(run.result, options.format, runConfig.plugins, {
    cwd: options.cwd,
    color: options.color ?? false,
    ...(options.outDir ? { outDir: options.outDir } : {}),
  });
};

const resolveTargetsFor = async (options: ILintTargetsOptions, runConfig: IRunConfig, inline: IInlineHtmlFile | null) =>
  inline ? inlineTargets(inline, options) : argumentTargets(options, runConfig);

export const lintTargets = async (options: ILintTargetsOptions): Promise<ILintTargetsResult> => {
  const runConfig = await resolveRunConfig(options.cwd, options.configPath, options);
  const inline = options.html !== undefined ? await writeInlineHtml(options.html, options.htmlName ?? INLINE_HTML_DEFAULT_NAME) : null;
  try {
    const targets = await resolveTargetsFor(options, runConfig, inline);
    const { run, snapshots } = await runLint(options, runConfig, targets);
    const shown = options.quiet ? keepErrorsOnly(run) : run;
    return { ...shown, output: await renderOutput(shown, options, runConfig), snapshots, runConfig };
  } finally {
    await inline?.cleanup();
  }
};
