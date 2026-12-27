import type { Command } from 'commander';
import { changedPagesSelector, loadPageHashes, renderAuditSummary, summarizeAudit } from '../audit/index';
import { EXIT_LINT_FAILURE, EXIT_OK, EXIT_RUN_FAILURE } from '../constants/index';
import { addLintOptions, lintOptionsFromFlags } from '../program/lint-options';
import { printZeroConfigNotice, writeReport } from '../program/report-output';
import { lintTargets } from '../runtime/index';
import type { ICommandEnv, ILintFlags } from '../types/index';

const uniquePageCount = (pageIds: readonly string[]): number => new Set(pageIds).size;

export const registerAuditCommand = (program: Command, env: ICommandEnv): void => {
  addLintOptions(program.command('audit [targets...]').description('lint and report pass / warn / fail'))
    .option('--changed', 'only pages whose content changed since `uiaudit baseline save`')
    .action(async (targets: string[], flags: ILintFlags & { changed?: boolean }) => {
      const selectPages = flags.changed ? changedPagesSelector(await loadPageHashes(env.io.cwd)) : undefined;

      const result = await lintTargets({
        ...lintOptionsFromFlags(targets, flags, env),
        ...(selectPages ? { selectPages } : {}),
      });

      printZeroConfigNotice(result, env, Boolean(flags.quiet));
      await writeReport(result.output, flags.output, env);

      const total = uniquePageCount(result.snapshots.map((snapshot) => snapshot.pageId));
      const summary = summarizeAudit(result.result, total, result.runConfig.config.maxWarnings);

      const failed = result.exitCode === EXIT_RUN_FAILURE;

      env.logger.info(renderAuditSummary(failed ? { ...summary, status: 'fail' } : summary));

      if (result.exitCode !== EXIT_OK) {
        env.setExitCode(result.exitCode);
      } else {
        env.setExitCode(summary.status === 'fail' ? EXIT_LINT_FAILURE : EXIT_OK);
      }
    });
};
