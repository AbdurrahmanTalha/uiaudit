import { relative, resolve } from 'node:path';
import type { Command } from 'commander';
import { baselineFileFrom, saveBaseline } from '@uiaudit/core';
import { DEFAULT_BASELINE_FILE } from '../constants/index.js';
import { savePageHashes } from '../audit/index.js';
import { addTargetOptions, lintOptionsFromFlags } from '../program/lint-options.js';
import { lintTargets } from '../runtime/index.js';
import type { ICommandEnv, ILintFlags } from '../types/index.js';

const registerSave = (baseline: Command, env: ICommandEnv): void => {
  addTargetOptions(baseline.command('save [targets...]').description('store current issues so later runs report only new ones')).action(
    async (targets: string[], flags: ILintFlags) => {
      const { baseline: chosen, ...rest } = flags;
      const result = await lintTargets({ ...lintOptionsFromFlags(targets, rest, env), baselinePath: false });
      const path = resolve(env.io.cwd, chosen ?? result.runConfig.config.baseline ?? DEFAULT_BASELINE_FILE);
      await saveBaseline(path, result.result.issues);
      const hashesPath = await savePageHashes(env.io.cwd, result.snapshots);
      const count = baselineFileFrom(result.result.issues).fingerprints.length;
      env.io.stdout(`Saved ${count} issue fingerprint(s) to ${relative(env.io.cwd, path)} and page hashes to ${relative(env.io.cwd, hashesPath)}.\n`);
    },
  );
};

export const registerBaselineCommand = (program: Command, env: ICommandEnv): void => {
  const baseline = program.command('baseline').description('manage the issue baseline');
  registerSave(baseline, env);
};
