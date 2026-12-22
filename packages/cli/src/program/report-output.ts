import { resolve } from 'node:path';
import pc from 'picocolors';
import { ZERO_CONFIG_NOTICE } from '../constants/index';
import type { ICliIo, ILintTargetsResult } from '../types/index';
import { writeTextFile } from '../utils/index';

export const printZeroConfigNotice = (result: ILintTargetsResult, io: ICliIo, quiet: boolean): void => {
  if (quiet || !result.runConfig.zeroConfig) {
    return;
  }

  io.stderr(`${pc.createColors(io.color).dim(`notice: ${ZERO_CONFIG_NOTICE}`)}\n`);
};

export const writeReport = async (output: string | null, file: string | undefined, io: ICliIo): Promise<void> => {
  if (output === null) {
    return;
  }

  if (file) {
    await writeTextFile(resolve(io.cwd, file), output);
    io.stderr(`Report written to ${file}\n`);

    return;
  }

  io.stdout(output.endsWith('\n') ? output : `${output}\n`);
};
