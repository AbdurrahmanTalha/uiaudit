import { describe, expect, it } from 'vitest';
import { matchIssues, scoreOutcomes } from '../src/scoring/index';
import type { ICaseOutcome, IGroundTruthLabel, IObservedIssue } from '../src/types/index';

const label = (faultId: string, ruleIds: string[], pageId: IGroundTruthLabel['pageId']): IGroundTruthLabel => ({
  faultId,
  ruleIds,
  category: 'physical',
  pageId,
});

const issue = (ruleId: string, pages: string[]): IObservedIssue => ({
  ruleId,
  category: 'physical',
  pages,
  message: ruleId,
});

const outcomeOf = (caseId: string, labels: IGroundTruthLabel[], issues: IObservedIssue[]): ICaseOutcome => ({
  caseId,
  labels,
  issues,
  ...matchIssues(labels, issues),
  durationMs: 1,
});

describe('matchIssues', () => {
  it('matches an issue by accepted rule and page', () => {
    const labels = [label('gap', ['spacing/off-scale', 'layout/sibling-spacing'], 'home')];

    const result = matchIssues(labels, [
      issue('layout/sibling-spacing', ['home']),
      issue('spacing/off-scale', ['contact']),
    ]);

    expect(result.matchedLabels).toHaveLength(1);
    expect(result.matchedIssues.map((item) => item.ruleId)).toEqual(['layout/sibling-spacing']);
    expect(result.falsePositives.map((item) => item.pages)).toEqual([['contact']]);
  });

  it('lets site-wide labels match issues on any page', () => {
    const result = matchIssues(
      [label('terms', ['content/term-variants'], 'site')],
      [issue('content/term-variants', ['home', 'services'])],
    );

    expect(result.missedLabels).toHaveLength(0);
    expect(result.falsePositives).toHaveLength(0);
  });
});

describe('scoreOutcomes', () => {
  it('computes precision over issues and recall over faults', () => {
    const outcomes = [
      outcomeOf(
        'a',
        [label('gap', ['spacing/off-scale'], 'home'), label('alt', ['a11y/image-alt'], 'home')],
        [issue('spacing/off-scale', ['home']), issue('spacing/off-scale', ['home'])],
      ),
      outcomeOf('b', [], [issue('component/drift', ['services'])]),
    ];

    const report = scoreOutcomes(outcomes, { seed: 1, pagesPerCase: 3, durationMs: 10 });

    expect(report.overall.recall).toBe(0.5);
    expect(report.overall.precision).toBeCloseTo(2 / 3);
    expect(report.cleanCases).toBe(1);
    expect(report.cleanCaseFalsePositives).toBe(1);
    expect(report.precisionByRule.find((row) => row.key === 'component/drift')?.precision).toBe(0);
    expect(report.recallByFault.find((row) => row.key === 'alt')).toMatchObject({ detected: 0, total: 1 });
  });
});
