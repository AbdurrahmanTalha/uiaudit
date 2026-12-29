import { defineFormatter, type IIssue, type ILintResult, type TSeverity } from '@uiaudit/core';
import { CAPTURE_FAILED_TEXT, SEVERITY_HEADINGS, SEVERITY_ORDER } from '../constants/index';
import {
  escapeMarkdownCell,
  hasCaptureFailures,
  issueCountText,
  issueDetail,
  issuePageLabel,
  pluralize,
  runFacts,
} from '../utils/index';

const tableRow = (cells: string[]): string => `| ${cells.join(' | ')} |`;

const tableHeader = (columns: string[]): string[] => [tableRow(columns), tableRow(columns.map(() => '---'))];

const codeCell = (value: string): string => `\`${value.replace(/`/g, "'")}\``;

const severityTable = (severity: TSeverity, issues: IIssue[], result: ILintResult, cwd: string): string[] => {
  if (issues.length === 0) {
    return [];
  }

  const rows = issues.map((issue) =>
    tableRow([
      codeCell(issue.ruleId),
      escapeMarkdownCell(issuePageLabel(issue, result, cwd)),
      escapeMarkdownCell(issue.message),
      escapeMarkdownCell(issueDetail(issue)),
    ]),
  );

  return [
    `### ${SEVERITY_HEADINGS[severity]} (${issues.length})`,
    '',
    ...tableHeader(['Rule', 'Page', 'Issue', 'Details']),
    ...rows,
    '',
  ];
};

const rewriteTable = (result: ILintResult, cwd: string): string[] => {
  const rewrites = result.issues.filter((issue) => issue.rewrite);

  if (rewrites.length === 0) {
    return [];
  }

  const rows = rewrites.map((issue) =>
    tableRow([
      escapeMarkdownCell(issuePageLabel(issue, result, cwd)),
      `${escapeMarkdownCell(issue.rewrite?.before ?? '')} → **${escapeMarkdownCell(issue.rewrite?.after ?? '')}**`,
      escapeMarkdownCell(issue.why || issue.message),
      codeCell(issue.ruleId),
    ]),
  );

  return [
    `### Content rewrites (${rewrites.length})`,
    '',
    ...tableHeader(['Page', 'Before → After', 'Why', 'Rule']),
    ...rows,
    '',
  ];
};

const headline = (result: ILintResult): string => {
  if (result.issues.length === 0 && hasCaptureFailures(result)) {
    return `❌ **${CAPTURE_FAILED_TEXT}**`;
  }

  return result.issues.length === 0
    ? `✅ **No issues** across ${pluralize(result.summary.pages, 'page', 'pages')}.`
    : `❌ **${issueCountText(result.issues)}**`;
};

const noticeLines = (result: ILintResult): string[] =>
  result.notices.length === 0 ? [] : [...result.notices.map((notice) => `> ${notice}`), ''];

export const renderMarkdown = (result: ILintResult, cwd: string): string => {
  const lines = [
    '## uiaudit report',
    '',
    headline(result),
    '',
    runFacts(result).join(' · '),
    '',
    ...noticeLines(result),
    ...SEVERITY_ORDER.flatMap((severity) =>
      severityTable(
        severity,
        result.issues.filter((issue) => issue.severity === severity),
        result,
        cwd,
      ),
    ),
    ...rewriteTable(result, cwd),
  ];

  return `${lines.join('\n').trimEnd()}\n`;
};

export const markdown = defineFormatter({
  id: 'markdown',
  format: (result, ctx) => renderMarkdown(result, ctx.cwd),
});
