import type { IBenchReport, IGroundTruthLabel, IObservedIssue, IPrecisionRow, IRecallRow } from '../types/index';
import { percent } from '../utils/index';

const table = (header: string[], rows: string[][]): string =>
  [
    `| ${header.join(' | ')} |`,
    `| ${header.map(() => '---').join(' | ')} |`,
    ...rows.map((row) => `| ${row.join(' | ')} |`),
  ].join('\n');

const recallTable = (title: string, rows: IRecallRow[]): string =>
  table(
    [title, 'detected', 'recall'],
    rows.map((row) => [row.key, `${row.detected}/${row.total}`, percent(row.recall)]),
  );

const precisionTable = (rows: IPrecisionRow[]): string =>
  table(
    ['rule', 'matched', 'false positives', 'precision'],
    rows.map((row) => [row.key, String(row.matched), String(row.falsePositives), percent(row.precision)]),
  );

const issueLine = (issue: IObservedIssue): string =>
  `- \`${issue.ruleId}\` (${issue.pages.join(', ') || 'site'}): ${issue.message}`;

const labelLine = (label: IGroundTruthLabel): string =>
  `- \`${label.faultId}\` on ${label.pageId} (expected ${label.ruleIds.join(' or ')})`;

const sampleSection = (title: string, lines: string[]): string =>
  lines.length === 0 ? '' : `\n## ${title}\n\n${lines.join('\n')}\n`;

export const renderMarkdownReport = (report: IBenchReport): string => `# uiaudit seeded-defect bench

Generated ${report.generatedAt} with seed ${report.seed}: ${report.cases} sites (${report.cleanCases} clean), ${report.pagesPerCase} pages each, ${(report.durationMs / 1000).toFixed(0)}s.

| metric | value |
| --- | --- |
| precision | ${percent(report.overall.precision)} (${report.overall.matchedIssues}/${report.overall.issues} issues) |
| recall | ${percent(report.overall.recall)} (${report.overall.detectedLabels}/${report.overall.labels} faults) |
| F1 | ${percent(report.overall.f1)} |
| false positives on clean sites | ${report.cleanCaseFalsePositives} |

## Recall by category

${recallTable('category', report.recallByCategory)}

## Recall by fault

${recallTable('fault', report.recallByFault)}

## Precision by rule

${precisionTable(report.precisionByRule)}
${sampleSection('False positive samples', report.falsePositiveSamples.map(issueLine))}${sampleSection('Missed fault samples', report.missedSamples.map(labelLine))}`;
