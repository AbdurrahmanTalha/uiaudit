import type { TExitCode } from '@uiaudit/core';

export interface ICliIo {
  cwd: string;
  color: boolean;
  stdout(text: string): void;
  stderr(text: string): void;
}

export interface ICommandEnv {
  io: ICliIo;
  setExitCode(code: TExitCode): void;
}
