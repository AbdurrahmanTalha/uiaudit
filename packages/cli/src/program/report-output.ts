import { resolve } from 'node:path';
import pc from 'picocolors';
import { ZERO_CONFIG_NOTICE } from '../constants/index.js';
import type { ICliIo, ILintTargetsResult } from '../types/index.js';
import { writeTextFile } from '../utils/index.js';

export const printNotices = (result: ILintTargetsResult, io: ICliIo, quiet: boolean): void => {
  if (quiet) return;
  const colors = pc.createColors(io.color);
  const notices = [...(result.runConfig.zeroConfig ? [ZERO_CONFIG_NOTICE] : []), ...result.result.notices];
  for (const notice of notices) io.stderr(`${colors.dim(`notice: ${notice}`)}\n`);
};

export const writeReport = async (output: string | null, file: string | undefined, io: ICliIo): Promise<void> => {
  if (output === null) return;
  if (file) {
    await writeTextFile(resolve(io.cwd, file), output);
    io.stderr(`Report written to ${file}\n`);
    return;
  }
  io.stdout(output.endsWith('\n') ? output : `${output}\n`);
};
