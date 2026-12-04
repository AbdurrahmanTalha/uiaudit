import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from 'playwright';
import type { IAxeResults, IAxeViolation, TAxeImpact } from '@uiaudit/core';
import { runInjectedAxe } from '../extract/index.js';
import type { IAxeRawResults, TAxeRawResult } from '../types/index.js';
import { loadAxeSource } from './axe-source.js';

const toTarget = (target: unknown): string[] =>
  Array.isArray(target) ? target.map((part) => (Array.isArray(part) ? part.join(' ') : String(part))) : [String(target)];

const toViolation = (result: TAxeRawResult): IAxeViolation => ({
  id: result.id,
  impact: (result.impact ?? null) as TAxeImpact,
  description: result.description,
  help: result.help,
  helpUrl: result.helpUrl,
  tags: result.tags,
  nodes: result.nodes.map((node) => ({
    target: toTarget(node.target),
    html: node.html,
    failureSummary: node.failureSummary,
  })),
});

const toAxeResults = (results: IAxeRawResults): IAxeResults => ({
  violations: results.violations.map(toViolation),
  incomplete: results.incomplete.map(toViolation),
});

const analyzeWithBuilder = async (page: Page): Promise<IAxeRawResults> => new AxeBuilder({ page }).analyze();

const analyzeByInjection = async (page: Page): Promise<IAxeRawResults> => {
  await page.evaluate(await loadAxeSource());
  return (await page.evaluate(runInjectedAxe)) as IAxeRawResults;
};

export const runAxe = async (page: Page): Promise<IAxeResults> => {
  try {
    return toAxeResults(await analyzeWithBuilder(page));
  } catch {
    return toAxeResults(await analyzeByInjection(page));
  }
};
