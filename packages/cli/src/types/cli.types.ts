import type { TExitCode, TLogger } from '@uiaudit/core';

export interface ICliIo {
  cwd: string;
  color: boolean;
  stdout(text: string): void;
  stderr(text: string): void;
}

export interface ICommandEnv {
  io: ICliIo;
  logger: TLogger;
  setExitCode(code: TExitCode): void;
}
