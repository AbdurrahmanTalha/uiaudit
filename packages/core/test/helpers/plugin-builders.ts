import { z } from 'zod';
import { defineAnalyzer, definePlugin, defineRule } from '../../src/index.js';
import type { IAnalyzerDefinition, IPluginDefinition, IRuleDefinition, IRuleMeta, IVisitors, IRuleContext } from '../../src/index.js';

export const makeRule = (
  id: string,
  create: (ctx: IRuleContext<any>) => IVisitors,
  meta: Partial<IRuleMeta<any>> = {},
): IRuleDefinition<any> =>
  defineRule<any>({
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

export const reportEveryNodeRule = (id: string, meta: Partial<IRuleMeta<any>> = {}): IRuleDefinition<any> =>
  makeRule(id, (ctx) => ({ node: (node) => ctx.report({ message: `node ${node.id}`, nodeIds: [node.id] }) }), meta);

export const makePlugin = (overrides: Partial<IPluginDefinition> & { name: string }): IPluginDefinition =>
  definePlugin({ apiVersion: 1, prefixes: [overrides.name], ...overrides });

export const makeAnalyzer = <T>(id: string, run: IAnalyzerDefinition<T>['run'], dependsOn: string[] = []): IAnalyzerDefinition<T> =>
  defineAnalyzer<T>({ id, dependsOn, run });

export const optionsRule = makeRule(
  'test/with-options',
  (ctx) => ({ page: () => ctx.report({ message: `max=${(ctx.options as { max: number }).max}` }) }),
  { scope: 'page', options: z.object({ max: z.number().int().default(3) }) },
);
