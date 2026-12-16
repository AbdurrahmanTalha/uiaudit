import { SCHEMA_VERSION, UNUSED_SUPPRESSION_RULE_ID } from '../constants/index';
import type {
  ILintResult,
  ILintResultPage,
  ILintResultRule,
  IPageSnapshot,
  IResultInput,
  IRuleInstance,
} from '../types/index';

const resultPage = (page: IPageSnapshot): ILintResultPage => ({
  pageId: page.pageId,
  url: page.url,
  viewport: page.viewport.name,
  title: page.title,
  screenshot: page.screenshot,
  ...(page.file ? { file: page.file } : {}),
});

const resultRules = (instances: IRuleInstance[]): ILintResultRule[] => {
  const byId = new Map<string, ILintResultRule>();

  for (const instance of instances) {
    if (!byId.has(instance.ruleId)) {
      const docsUrl = instance.rule.meta.docs.url;

      byId.set(instance.ruleId, {
        id: instance.ruleId,
        severity: instance.severity,
        source: instance.plugin.name,
        ...(docsUrl ? { docsUrl } : {}),
      });
    }
  }

  return [...byId.values()];
};

const countSeverity = (input: IResultInput, severity: string): number =>
  input.issues.filter((issue) => issue.severity === severity).length;

export const buildLintResult = (input: IResultInput): ILintResult => ({
  schemaVersion: SCHEMA_VERSION,
  tool: { name: 'uiaudit', version: input.version },
  issues: input.issues,
  pages: input.session.pages.map(resultPage),
  summary: {
    errors: countSeverity(input, 'error'),
    warnings: countSeverity(input, 'warning'),
    infos: countSeverity(input, 'info'),
    suppressed: input.suppressed,
    baselined: input.baselined,
    staleSuppressions: input.issues.filter((issue) => issue.ruleId === UNUSED_SUPPRESSION_RULE_ID).length,
    pages: input.session.pages.length,
    flows: input.session.flows.length,
    durationMs: Date.now() - input.startedAt,
  },
  notices: input.notices,
  rules: resultRules(input.instances),
});
