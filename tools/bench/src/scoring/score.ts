import { SAMPLE_LIMIT } from '../constants/index';
import type {
  IBenchReport,
  ICaseOutcome,
  IGroundTruthLabel,
  IObservedIssue,
  IOverallScore,
  IPrecisionRow,
  IRecallRow,
  IScoreInput,
} from '../types/index';
import { harmonicMean, ratio } from '../utils/index';

const countBy = <T>(items: T[], keyOf: (item: T) => string): Map<string, number> => {
  const counts = new Map<string, number>();

  for (const item of items) {
    counts.set(keyOf(item), (counts.get(keyOf(item)) ?? 0) + 1);
  }

  return counts;
};

const recallRows = (outcomes: ICaseOutcome[], keyOf: (label: IGroundTruthLabel) => string): IRecallRow[] => {
  const totals = countBy(
    outcomes.flatMap((outcome) => outcome.labels),
    keyOf,
  );

  const detected = countBy(
    outcomes.flatMap((outcome) => outcome.matchedLabels),
    keyOf,
  );

  return [...totals.entries()]
    .map(([key, total]) => {
      const found = detected.get(key) ?? 0;

      return { key, detected: found, total, recall: ratio(found, total) };
    })
    .sort((a, b) => a.key.localeCompare(b.key));
};

const precisionRows = (outcomes: ICaseOutcome[]): IPrecisionRow[] => {
  const matched = countBy(
    outcomes.flatMap((outcome) => outcome.matchedIssues),
    (issue) => issue.ruleId,
  );

  const falsePositives = countBy(
    outcomes.flatMap((outcome) => outcome.falsePositives),
    (issue) => issue.ruleId,
  );

  const keys = new Set([...matched.keys(), ...falsePositives.keys()]);

  return [...keys]
    .map((key) => {
      const good = matched.get(key) ?? 0;
      const bad = falsePositives.get(key) ?? 0;

      return { key, matched: good, falsePositives: bad, precision: ratio(good, good + bad) };
    })
    .sort((a, b) => a.key.localeCompare(b.key));
};

const overallScore = (outcomes: ICaseOutcome[]): IOverallScore => {
  const labels = outcomes.reduce((sum, outcome) => sum + outcome.labels.length, 0);
  const detectedLabels = outcomes.reduce((sum, outcome) => sum + outcome.matchedLabels.length, 0);
  const matchedIssues = outcomes.reduce((sum, outcome) => sum + outcome.matchedIssues.length, 0);
  const falsePositives = outcomes.reduce((sum, outcome) => sum + outcome.falsePositives.length, 0);
  const precision = ratio(matchedIssues, matchedIssues + falsePositives);
  const recall = ratio(detectedLabels, labels);

  return {
    labels,
    detectedLabels,
    issues: matchedIssues + falsePositives,
    matchedIssues,
    falsePositives,
    precision,
    recall,
    f1: harmonicMean(precision, recall),
  };
};

const cleanFalsePositives = (outcomes: ICaseOutcome[]): number =>
  outcomes
    .filter((outcome) => outcome.labels.length === 0)
    .reduce((sum, outcome) => sum + outcome.falsePositives.length, 0);

const samples = <T>(items: T[]): T[] => items.slice(0, SAMPLE_LIMIT);

export const scoreOutcomes = (outcomes: ICaseOutcome[], input: IScoreInput): IBenchReport => ({
  generatedAt: new Date().toISOString(),
  seed: input.seed,
  cases: outcomes.length,
  cleanCases: outcomes.filter((outcome) => outcome.labels.length === 0).length,
  pagesPerCase: input.pagesPerCase,
  durationMs: input.durationMs,
  overall: overallScore(outcomes),
  recallByCategory: recallRows(outcomes, (label) => label.category),
  recallByFault: recallRows(outcomes, (label) => label.faultId),
  precisionByRule: precisionRows(outcomes),
  cleanCaseFalsePositives: cleanFalsePositives(outcomes),
  falsePositiveSamples: samples(outcomes.flatMap((outcome): IObservedIssue[] => outcome.falsePositives)),
  missedSamples: samples(outcomes.flatMap((outcome) => outcome.missedLabels)),
});
