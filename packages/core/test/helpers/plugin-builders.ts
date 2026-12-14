import { z } from 'zod';
import type {
  IAnalyzerDefinition,
  IPluginDefinition,
  IRuleContext,
  IRuleDefinition,
  IRuleMeta,
  IVisitors,
} from '../../src/index';
import { defineAnalyzer, definePlugin, defineRule } from '../../src/index';

export const makeRule = (
  id: string,
  create: (ctx: IRuleContext<unknown>) => IVisitors,
  meta: Partial<IRuleMeta<unknown>> = {},
): IRuleDefinition<unknown> =>
  defineRule<unknown>({
    meta: {
      id,
      category: 'physical',
      description: `${id} test rule`,
      defaultSeverity: 'warning',
      scope: 'node',
      docs: { why: `${id} matters` },
      ...meta,
    },
    create,
  });

export const reportEveryNodeRule = (id: string, meta: Partial<IRuleMeta<unknown>> = {}): IRuleDefinition<unknown> =>
  makeRule(id, (ctx) => ({ node: (node) => ctx.report({ message: `node ${node.id}`, nodeIds: [node.id] }) }), meta);

export const makePlugin = (overrides: Partial<IPluginDefinition> & { name: string }): IPluginDefinition =>
  definePlugin({ apiVersion: 1, prefixes: [overrides.name], ...overrides });

export const makeAnalyzer = <T>(
  id: string,
  run: IAnalyzerDefinition<T>['run'],
  dependsOn: string[] = [],
): IAnalyzerDefinition<T> => defineAnalyzer<T>({ id, dependsOn, run });

export const optionsRule = makeRule(
  'test/with-options',
  (ctx) => ({ page: () => ctx.report({ message: `max=${(ctx.options as { max: number }).max}` }) }),
  { scope: 'page', options: z.object({ max: z.number().int().default(3) }) },
);
