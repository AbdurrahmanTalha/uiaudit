import { DEFAULT_BENCH_OPTIONS } from './constants/index.js';
import type { IBenchOptions } from './types/index.js';

const numberFlag = (args: string[], name: string): number | undefined => {
  const index = args.indexOf(`--${name}`);
  const value = index >= 0 ? Number(args[index + 1]) : Number.NaN;
  return Number.isFinite(value) ? value : undefined;
};

export const parseBenchArgs = (args: string[]): IBenchOptions => ({
  ...DEFAULT_BENCH_OPTIONS,
  seed: numberFlag(args, 'seed') ?? DEFAULT_BENCH_OPTIONS.seed,
  cases: numberFlag(args, 'cases') ?? DEFAULT_BENCH_OPTIONS.cases,
  faultsPerCase: numberFlag(args, 'faults') ?? DEFAULT_BENCH_OPTIONS.faultsPerCase,
  cleanEvery: numberFlag(args, 'clean-every') ?? DEFAULT_BENCH_OPTIONS.cleanEvery,
});
