import { resolve } from 'node:path';
import pc from 'picocolors';
import { DEFAULT_FORMAT, ZERO_CONFIG_NOTICE } from '../constants/index';
import type { ICliIo, ILintTargetsResult } from '../types/index';
import { writeTextFile } from '../utils/index';

const reportShowsNotices = (format: string | undefined): boolean => format === undefined || format === DEFAULT_FORMAT;

export const printNotices = (result: ILintTargetsResult, io: ICliIo, quiet: boolean, format?: string): void => {
  if (quiet) {
    return;
  }

  const colors = pc.createColors(io.color);
  const resultNotices = reportShowsNotices(format) ? [] : result.result.notices;
  const notices = [...(result.runConfig.zeroConfig ? [ZERO_CONFIG_NOTICE] : []), ...resultNotices];

  for (const notice of notices) {
    io.stderr(`${colors.dim(`notice: ${notice}`)}\n`);
  }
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
