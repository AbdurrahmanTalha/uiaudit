import { stableHash } from '@uiaudit/core';
import { AGREEMENT_VOTES, WHOLE_VALUE_AGREEMENT_PREFIX } from '../constants/index.js';
import type { IAgreementSummary, IRunOutcome, TAgreementKeysFn } from '../types/index.js';
import { stableStringify } from './json-output.js';

export const requiredVotes = (runs: number): number => Math.min(runs, AGREEMENT_VOTES);

export const agreementThresholdFor = (runs: number): number => requiredVotes(runs) / runs;

export const wholeValueKeys: TAgreementKeysFn = (value) => [`${WHOLE_VALUE_AGREEMENT_PREFIX}${stableHash(stableStringify(value))}`];

export const uniqueKeys = (keysOf: TAgreementKeysFn, value: unknown): string[] => [...new Set(keysOf(value))];

const voteCounts = (outcomes: IRunOutcome[]): Map<string, number> => {
  const counts = new Map<string, number>();
  for (const outcome of outcomes) for (const key of outcome.keys) counts.set(key, (counts.get(key) ?? 0) + 1);
  return counts;
};

const agreedCount = (outcome: IRunOutcome, agreed: Set<string>): number => outcome.keys.filter((key) => agreed.has(key)).length;

const pickBest = (outcomes: IRunOutcome[], agreed: Set<string>): IRunOutcome =>
  outcomes.reduce((best, outcome) => (agreedCount(outcome, agreed) > agreedCount(best, agreed) ? outcome : best));

export const summarizeAgreement = (outcomes: IRunOutcome[], runs: number): IAgreementSummary => {
  const counts = voteCounts(outcomes);
  const votes = requiredVotes(runs);
  const agreement = Object.fromEntries([...counts].sort(([a], [b]) => a.localeCompare(b)).map(([key, count]) => [key, count / runs]));
  const agreed = new Set([...counts].filter(([, count]) => count >= votes).map(([key]) => key));
  return { agreement, agreed, best: pickBest(outcomes, agreed) };
};
