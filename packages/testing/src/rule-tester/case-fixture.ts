import type { TFlowDef, TProductContext, TProductContextInput } from '@uiaudit/core';
import { flowDefSchema, productContextSchema } from '@uiaudit/core';
import { DEFAULT_PAGE_ID } from '../constants/index';
import type { IRuleTesterCase, IRuleTesterOptions, TFixturePages } from '../types/index';

const hasContextInput = (tester: IRuleTesterOptions, testCase: IRuleTesterCase<unknown>): boolean =>
  tester.context !== undefined || testCase.context !== undefined;

const mergedContextInput = (tester: IRuleTesterOptions, testCase: IRuleTesterCase<unknown>): TProductContextInput => ({
  ...(tester.context ?? {}),
  ...(testCase.context ?? {}),
});

export const caseFlows = (testCase: IRuleTesterCase<unknown>): TFlowDef[] =>
  (testCase.flows ?? []).map((flow) => flowDefSchema.parse(flow));

export const caseContext = (tester: IRuleTesterOptions, testCase: IRuleTesterCase<unknown>): TProductContext | null => {
  if (!hasContextInput(tester, testCase)) {
    return null;
  }

  const context = productContextSchema.parse(mergedContextInput(tester, testCase));

  return { ...context, flows: [...context.flows, ...caseFlows(testCase)] };
};

export const flowsToRun = (context: TProductContext | null, testCase: IRuleTesterCase<unknown>): TFlowDef[] =>
  context ? context.flows : caseFlows(testCase);

export const casePages = (testCase: IRuleTesterCase<unknown>): TFixturePages => {
  const pages: TFixturePages = { ...(testCase.pages ?? {}) };

  if (testCase.html !== undefined) {
    pages[DEFAULT_PAGE_ID] = testCase.html;
  }

  if (Object.keys(pages).length === 0) {
    throw new Error('A RuleTester case needs `html` or `pages`');
  }

  return pages;
};

export const caseCss = (tester: IRuleTesterOptions, testCase: IRuleTesterCase<unknown>): string =>
  [tester.css, testCase.css].filter((css): css is string => Boolean(css)).join('\n');
