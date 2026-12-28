import { relative, resolve } from 'node:path';
import { baselineFileFrom, saveBaseline } from '@uiaudit/core';
import type { Command } from 'commander';
import { savePageHashes } from '../audit/index';
import { DEFAULT_BASELINE_FILE, EXIT_RUN_FAILURE } from '../constants/index';
import { addTargetOptions, lintOptionsFromFlags } from '../program/lint-options';
import { lintTargets } from '../runtime/index';
import type { ICommandEnv, ILintFlags } from '../types/index';

const registerSave = (baseline: Command, env: ICommandEnv): void => {
  addTargetOptions(
    baseline.command('save [targets...]').description('store current issues so later runs report only new ones'),
  ).action(async (targets: string[], flags: ILintFlags) => {
    const { baseline: chosen, ...rest } = flags;
    const result = await lintTargets({ ...lintOptionsFromFlags(targets, rest, env), baselinePath: false });

    if (result.exitCode === EXIT_RUN_FAILURE) {
      env.logger.error('Baseline not saved because the run failed.');
      env.setExitCode(result.exitCode);

      return;
    }

    const path = resolve(env.io.cwd, chosen ?? result.runConfig.config.baseline ?? DEFAULT_BASELINE_FILE);

    await saveBaseline(path, result.result.issues);

    const hashesPath = await savePageHashes(env.io.cwd, result.snapshots);
    const count = baselineFileFrom(result.result.issues).fingerprints.length;

    env.logger.info(
      `Saved ${count} issue fingerprint(s) to ${relative(env.io.cwd, path)} and page hashes to ${relative(env.io.cwd, hashesPath)}.`,
    );
  });
};

export const registerBaselineCommand = (program: Command, env: ICommandEnv): void => {
  const baseline = program.command('baseline').description('manage the issue baseline');

  registerSave(baseline, env);
};
