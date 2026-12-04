import { defineFormatter, type IIssue, type ILintResult, type TSeverity } from '@uiaudit/core';
import {
  SARIF_FALLBACK_URI,
  SARIF_FINGERPRINT_KEY,
  SARIF_LEVEL_BY_SEVERITY,
  SARIF_SCHEMA_URI,
  SARIF_VERSION,
  TOOL_INFORMATION_URI,
} from '../constants/index.js';
import type { ISarifLocation, ISarifLog, ISarifResult, ISarifRule } from '../types/index.js';
import { issueTarget, pageTarget } from '../utils/index.js';

const firstIssueFor = (result: ILintResult, ruleId: string): IIssue | undefined =>
  result.issues.find((issue) => issue.ruleId === ruleId);

const ruleSeverities = (result: ILintResult): Map<string, { severity: TSeverity; source?: string }> => {
  const severities = new Map<string, { severity: TSeverity; source?: string }>();
  for (const rule of result.rules) severities.set(rule.id, { severity: rule.severity, source: rule.source });
  for (const issue of result.issues) {
    if (!severities.has(issue.ruleId)) severities.set(issue.ruleId, { severity: issue.severity, source: issue.source });
  }
  return severities;
};

const buildRule = (result: ILintResult, id: string, severity: TSeverity, source?: string): ISarifRule => {
  const sample = firstIssueFor(result, id);
  const why = sample?.why;
  return {
    id,
    name: id,
    shortDescription: { text: id },
    ...(why ? { fullDescription: { text: why }, help: { text: why } } : {}),
    defaultConfiguration: { level: SARIF_LEVEL_BY_SEVERITY[severity] },
    properties: { ...(sample ? { category: String(sample.category) } : {}), ...(source ? { source } : {}) },
  };
};

const buildRules = (result: ILintResult): ISarifRule[] =>
  [...ruleSeverities(result)].map(([id, { severity, source }]) => buildRule(result, id, severity, source));

const fallbackUri = (result: ILintResult, cwd: string): string => {
  const firstPage = result.pages[0];
  return firstPage ? pageTarget(firstPage, cwd) : SARIF_FALLBACK_URI;
};

const buildLocation = (issue: IIssue, result: ILintResult, cwd: string): ISarifLocation => {
  const uri = issueTarget(issue, result, cwd) ?? fallbackUri(result, cwd);
  const selectors = issue.location.selectors.map((name) => ({ name, kind: 'element' }));
  return {
    physicalLocation: { artifactLocation: { uri }, region: { startLine: 1 } },
    ...(selectors.length > 0 ? { logicalLocations: selectors } : {}),
  };
};

const resultMessage = (issue: IIssue): string => {
  const suffix = issue.rewrite ? ` Suggested: "${issue.rewrite.before}" → "${issue.rewrite.after}".` : '';
  return `${issue.message}${suffix}`;
};

const buildResult = (issue: IIssue, result: ILintResult, cwd: string, ruleIndex: number): ISarifResult => ({
  ruleId: issue.ruleId,
  ruleIndex,
  level: SARIF_LEVEL_BY_SEVERITY[issue.severity],
  message: { text: resultMessage(issue) },
  locations: [buildLocation(issue, result, cwd)],
  partialFingerprints: { [SARIF_FINGERPRINT_KEY]: issue.fingerprint },
  properties: {
    category: issue.category,
    source: issue.source,
    confidence: issue.confidence,
    viewport: issue.location.viewport,
    url: issue.location.url,
    pages: issue.location.pages,
    selectors: issue.location.selectors,
    ...(issue.fix ? { fix: issue.fix.text } : {}),
  },
});

export const buildSarifLog = (result: ILintResult, cwd: string): ISarifLog => {
  const rules = buildRules(result);
  const indexById = new Map(rules.map((rule, index) => [rule.id, index]));
  return {
    $schema: SARIF_SCHEMA_URI,
    version: SARIF_VERSION,
    runs: [
      {
        tool: { driver: { name: result.tool.name, version: result.tool.version, informationUri: TOOL_INFORMATION_URI, rules } },
        results: result.issues.map((issue) => buildResult(issue, result, cwd, indexById.get(issue.ruleId) ?? 0)),
      },
    ],
  };
};

export const sarif = defineFormatter({
  id: 'sarif',
  format: (result, ctx) => JSON.stringify(buildSarifLog(result, ctx.cwd), null, 2),
});
