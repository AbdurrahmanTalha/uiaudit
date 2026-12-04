import type { IIssue, ILintResult, TSeverity } from '@uiaudit/core';

const fixtureIssue = (ruleId: string, severity: TSeverity, message: string): IIssue => ({
  ruleId,
  category: 'content',
  severity,
  message,
  why: '',
  location: { pageId: 'home', url: null, viewport: 'desktop', pages: ['home'], nodeIds: [], textIds: [], selectors: [], boxes: [] },
  source: 'rule',
  confidence: 1,
  fingerprint: `${ruleId}-fingerprint`,
});

export const fixtureLintResult = (): ILintResult => ({
  schemaVersion: 1,
  tool: { name: 'uiaudit', version: '0.0.0' },
  issues: [
    fixtureIssue('content/button-label', 'warning', 'Button "Submit" is vague'),
    fixtureIssue('visual/contrast', 'warning', 'Price text has low contrast'),
    fixtureIssue('visual/spacing', 'info', 'Uneven spacing'),
  ],
  pages: [],
  summary: { errors: 0, warnings: 2, infos: 1, suppressed: 0, baselined: 0, staleSuppressions: 0, pages: 1, flows: 0, durationMs: 1 },
  notices: [],
  rules: [],
});
