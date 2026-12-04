import type { Command } from 'commander';
import { DEFAULT_FORMAT } from '../constants/index.js';
import type { ICommandEnv, ILintFlags, ILintTargetsOptions } from '../types/index.js';
import { listArgSchema, maxWarningsSchema } from '../validators/index.js';
import { collectValues, parseWith } from '../utils/index.js';

const parseMaxWarnings = (value: string): number => parseWith(maxWarningsSchema, value, '--max-warnings');
const parseList = (value: string): string[] => parseWith(listArgSchema, value, 'list');

export const addConfigOption = (command: Command): Command => command.option('-c, --config <file>', 'path to a uiaudit config file');

export const addTargetOptions = (command: Command): Command =>
  addConfigOption(command)
    .option('--rule <id>', 'run only this rule (repeatable)', collectValues)
    .option('--ai', 'run AI rules (needs the AI plugin)')
    .option('--no-ai', 'skip AI rules')
    .option('--ai-explain', 'add a plain-language explanation to every issue (needs the AI plugin)')
    .option('--viewports <list>', 'viewports to capture, e.g. mobile,desktop', parseList)
    .option('--baseline <file>', 'report only issues not in this baseline file')
    .option('--context <file>', 'audit context file (uiaudit.context.yaml)')
    .option('--profile <name>', 'auth profile to capture with')
    .option('--no-cache', 'do not reuse cached snapshots');

export const addLintOptions = (command: Command): Command =>
  addTargetOptions(command)
    .option('-f, --format <id>', 'stylish|json|sarif|markdown|html|csv|github|junit', DEFAULT_FORMAT)
    .option('-o, --output <file>', 'write the report to a file instead of stdout')
    .option('--max-warnings <n>', 'fail when there are more warnings than this', parseMaxWarnings)
    .option('-q, --quiet', 'report errors only');

export const lintOptionsFromFlags = (targets: string[], flags: ILintFlags, env: ICommandEnv): ILintTargetsOptions => ({
  cwd: env.io.cwd,
  targets,
  color: env.io.color && !flags.output,
  ...(flags.config ? { configPath: flags.config } : {}),
  ...(flags.format ? { format: flags.format } : {}),
  ...(flags.rule?.length ? { rules: flags.rule } : {}),
  ...(flags.ai !== undefined ? { ai: flags.ai } : {}),
  ...(flags.aiExplain ? { aiExplain: true } : {}),
  ...(flags.viewports?.length ? { viewports: flags.viewports } : {}),
  ...(flags.baseline ? { baselinePath: flags.baseline } : {}),
  ...(flags.context ? { contextPath: flags.context } : {}),
  ...(flags.profile ? { profile: flags.profile } : {}),
  ...(flags.maxWarnings !== undefined ? { maxWarnings: flags.maxWarnings } : {}),
  ...(flags.quiet ? { quiet: true } : {}),
  ...(flags.cache === false ? { noCache: true } : {}),
});
