import type { ICliIo } from '../../../src/index.js';

export interface ITestProject {
  dir: string;
  cleanup(): Promise<void>;
}

export interface IMemoryIo {
  io: ICliIo;
  out(): string;
  err(): string;
}

export interface ICreateProjectOptions {
  config?: boolean;
}
