import { resolve } from 'node:path';
import { ZERO_CONFIG_NOTICE } from '../constants/index';
import type { ICommandEnv, ILintTargetsResult } from '../types/index';
import { writeTextFile } from '../utils/index';

export const printZeroConfigNotice = (result: ILintTargetsResult, env: ICommandEnv, quiet: boolean): void => {
  if (quiet || !result.runConfig.zeroConfig) {
    return;
  }

  env.logger.info(ZERO_CONFIG_NOTICE);
};

export const writeReport = async (output: string | null, file: string | undefined, env: ICommandEnv): Promise<void> => {
  if (output === null) {
    return;
  }

  if (file) {
    await writeTextFile(resolve(env.io.cwd, file), output);
    env.logger.info(`Report written to ${file}`);

    return;
  }

  env.io.stdout(output.endsWith('\n') ? output : `${output}\n`);
};
