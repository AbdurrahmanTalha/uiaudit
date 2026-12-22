import { relative } from 'node:path';
import type { IHtmlFixResult } from '@uiaudit/core';
import { applyHtmlFixes } from '@uiaudit/core';
import type { Command } from 'commander';
import { addTargetOptions, lintOptionsFromFlags } from '../program/lint-options';
import { lintTargets } from '../runtime/index';
import type { ICommandEnv, ILintFlags } from '../types/index';
import { plural } from '../utils/index';

const describeFix = (fix: IHtmlFixResult, cwd: string, dryRun: boolean): string[] => [
  `${relative(cwd, fix.file)}: ${plural(fix.applied, 'fix')} ${dryRun ? 'would be applied' : 'applied'}${fix.skipped > 0 ? `, ${fix.skipped} skipped` : ''}`,
  ...fix.skippedReasons.map((reason) => `  skipped: ${reason}`),
];

export const registerFixCommand = (program: Command, env: ICommandEnv): void => {
  addTargetOptions(program.command('fix [targets...]').description('apply html-fixable issues to local .html files'))
    .option('--dry-run', 'show the fixes without writing files')
    .action(async (targets: string[], flags: ILintFlags & { dryRun?: boolean }) => {
      const result = await lintTargets(lintOptionsFromFlags(targets, flags, env));
      const dryRun = Boolean(flags.dryRun);
      const fixes = await applyHtmlFixes(result.result.issues, env.io.cwd, dryRun);

      if (fixes.length === 0) {
        env.logger.info('No html-fixable issues in local files.');
      }

      for (const fix of fixes) {
        for (const line of describeFix(fix, env.io.cwd, dryRun)) {
          env.logger.info(line);
        }
      }
    });
};
