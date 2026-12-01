import { INPUT_ENV_PREFIX, SPACE_PATTERN } from '../constants/index.js';
import type { TActionInputs } from '../types/index.js';
import { actionInputsSchema } from '../validators/index.js';

export const inputEnvName = (name: string): string => `${INPUT_ENV_PREFIX}${name.replace(SPACE_PATTERN, '_').toUpperCase()}`;

export const readInput = (env: NodeJS.ProcessEnv, name: string): string | undefined => env[inputEnvName(name)]?.trim();

export const readActionInputs = (env: NodeJS.ProcessEnv): TActionInputs =>
  actionInputsSchema.parse({
    targets: readInput(env, 'targets'),
    config: readInput(env, 'config'),
    workingDirectory: readInput(env, 'working-directory'),
    sarifFile: readInput(env, 'sarif-file'),
    maxWarnings: readInput(env, 'max-warnings'),
    baseline: readInput(env, 'baseline'),
    ai: readInput(env, 'ai'),
    failOnIssues: readInput(env, 'fail-on-issues'),
    comment: readInput(env, 'comment'),
    githubToken: readInput(env, 'github-token'),
  });
