import type { z } from 'zod';
import type { actionInputsSchema } from '../validators/inputs.validators.js';

export type TActionInputs = z.infer<typeof actionInputsSchema>;

export interface IActionEnv {
  env: NodeJS.ProcessEnv;
  cwd: string;
  stdout(text: string): void;
  fetch?: typeof fetch;
}

export interface IActionOutcome {
  exitCode: number;
  stepExitCode: number;
  sarifPath: string;
  summaryWritten: boolean;
  annotations: number;
  commentPosted: boolean;
}

export interface IPullRequestTarget {
  apiUrl: string;
  repository: string;
  number: number;
  token: string;
}
