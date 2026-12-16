import type { IAxeViolation, IAxeViolationNode, IIssueInput, IPageSnapshot, TSeverity } from '@uiaudit/core';
import { FAILURE_SUMMARY_HEADER_PATTERN, IMPACT_SEVERITY, UNKNOWN_IMPACT_SEVERITY } from '../constants/index';
import { axeTargetKey, resolveAxeNodeId } from './axe-target';

export const impactSeverity = (violation: IAxeViolation): TSeverity =>
  violation.impact ? IMPACT_SEVERITY[violation.impact] : UNKNOWN_IMPACT_SEVERITY;

export const failureDetail = (node: IAxeViolationNode): string | undefined =>
  (node.failureSummary ?? '')
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line !== '' && !FAILURE_SUMMARY_HEADER_PATTERN.test(line));

const messageFor = (violation: IAxeViolation, node: IAxeViolationNode, withAxeId: boolean): string => {
  const detail = failureDetail(node);
  const prefix = withAxeId ? `[${violation.id}] ` : '';

  return detail ? `${prefix}${violation.help}: ${detail}` : `${prefix}${violation.help}`;
};

export const axeIssue = (
  page: IPageSnapshot,
  violation: IAxeViolation,
  node: IAxeViolationNode,
  withAxeId: boolean,
): IIssueInput => {
  const nodeId = resolveAxeNodeId(page, node.target);
  const selector = axeTargetKey(node.target);

  return {
    message: messageFor(violation, node, withAxeId),
    why: violation.description,
    severity: impactSeverity(violation),
    ...(nodeId ? { nodeIds: [nodeId] } : { pageIds: [page.pageId] }),
    fix: { kind: 'suggestion', text: `${failureDetail(node) ?? violation.help} See ${violation.helpUrl}` },
    data: {
      axeId: violation.id,
      impact: violation.impact,
      selector,
      html: node.html,
      helpUrl: violation.helpUrl,
      tags: violation.tags,
    },
    key: `${violation.id}|${selector}`,
  };
};

export const pageViolations = (page: IPageSnapshot, includeIncomplete: boolean): IAxeViolation[] => {
  if (!page.a11y) {
    return [];
  }

  return includeIncomplete ? [...page.a11y.violations, ...page.a11y.incomplete] : page.a11y.violations;
};
