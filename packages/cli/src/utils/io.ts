import type { ICliIo } from '../types/index.js';

export const processIo = (cwd: string = process.cwd()): ICliIo => ({
  cwd,
  color: Boolean(process.stdout.isTTY) && !process.env.NO_COLOR,
  stdout: (text) => process.stdout.write(text),
  stderr: (text) => process.stderr.write(text),
});

export const writeLine = (write: (text: string) => void, line = ''): void => write(`${line}\n`);
