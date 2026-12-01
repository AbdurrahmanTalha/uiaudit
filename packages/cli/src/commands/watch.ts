import { resolve } from 'node:path';
import type { Command } from 'commander';
import { addLintOptions, lintOptionsFromFlags } from '../program/lint-options.js';
import { printNotices, writeReport } from '../program/report-output.js';
import { abortOnInterrupt, lintTargets, watchFile } from '../runtime/index.js';
import type { ICommandEnv, ILintFlags } from '../types/index.js';
import { describeError } from '../utils/index.js';

const lintOnce = async (file: string, flags: ILintFlags, env: ICommandEnv): Promise<void> => {
  try {
    const result = await lintTargets(lintOptionsFromFlags([file], flags, env));
    printNotices(result, env.io, true);
    await writeReport(result.output, flags.output, env.io);
    env.setExitCode(result.exitCode);
  } catch (error) {
    env.io.stderr(`${describeError(error)}\n`);
  }
};

export const registerWatchCommand = (program: Command, env: ICommandEnv): void => {
  addLintOptions(program.command('watch <file>').description('re-lint a file on every save')).action(
    async (file: string, flags: ILintFlags) => {
      await lintOnce(file, flags, env);
      env.io.stderr(`Watching ${file} (Ctrl+C to stop)\n`);
      await watchFile(resolve(env.io.cwd, file), () => lintOnce(file, flags, env), abortOnInterrupt());
    },
  );
};
