import { lint, resolveViewports } from '@uiaudit/core';
import type { IIssue, IRuleDefinition } from '@uiaudit/core';
import { A11Y_RULE_PREFIX, STATES_REQUIREMENT } from '../constants/index.js';
import { renderFixture } from '../fixtures/index.js';
import type { ICaseRunInput, IRuleTesterCase, IRuleTesterOptions } from '../types/index.js';
import { caseContext, caseCss, casePages, flowsToRun } from './case-fixture.js';
import { buildSyntheticPlugin, extractorsOf, pluginLlmOf } from './synthetic-plugin.js';

const needsStates = <O>(rule: IRuleDefinition<O>, tester: IRuleTesterOptions): boolean =>
  tester.states ?? rule.meta.requires?.includes(STATES_REQUIREMENT) ?? false;

const needsA11y = <O>(rule: IRuleDefinition<O>, tester: IRuleTesterOptions): boolean =>
  tester.a11y ?? rule.meta.id.startsWith(`${A11Y_RULE_PREFIX}/`);

const caseViewports = <O>(tester: IRuleTesterOptions, testCase: IRuleTesterCase<O>) =>
  resolveViewports(testCase.viewports ?? tester.viewports);

export const runRuleCase = async <O>({ rule, testCase, tester }: ICaseRunInput<O>): Promise<IIssue[]> => {
  const plugins = tester.plugins ?? [];
  const context = caseContext(tester, testCase);
  const rendered = await renderFixture({
    pages: casePages(testCase),
    css: caseCss(tester, testCase),
    viewports: caseViewports(tester, testCase),
    flows: flowsToRun(context, testCase),
    context,
    extractors: extractorsOf(plugins),
    states: needsStates(rule, tester),
    a11y: needsA11y(rule, tester),
  });
  const llm = testCase.llm ?? pluginLlmOf(plugins);
  const run = await lint({
    cwd: rendered.location.directory,
    config: {
      plugins: [buildSyntheticPlugin(rule, plugins, llm)],
      rules: { [rule.meta.id]: [rule.meta.defaultSeverity, (testCase.options ?? {}) as Record<string, unknown>] },
    },
    context,
    snapshots: { pages: rendered.pages, flows: rendered.flows },
    onlyRules: [rule.meta.id],
    baselinePath: false,
  });
  return run.result.issues;
};
