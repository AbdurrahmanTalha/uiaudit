import type { IUINode } from '@uiaudit/core';
import { defineRule } from '@uiaudit/core';
import type { TOnePrimaryButtonOptions } from '../types/index';
import { onePrimaryButtonOptionsSchema } from '../validators/index';

const classesOf = (node: IUINode): string[] => (node.attrs.class ?? '').split(/\s+/).filter(Boolean);

const isPrimaryButton = (node: IUINode, className: string): boolean =>
  node.role === 'button' && classesOf(node).includes(className);

export const onePrimaryButton = defineRule<TOnePrimaryButtonOptions>({
  meta: {
    id: 'acme/one-primary-button',
    category: 'physical',
    description: 'A page should have at most one primary button',
    defaultSeverity: 'warning',
    scope: 'page',
    options: onePrimaryButtonOptionsSchema,
    docs: { why: 'Several primary buttons compete for attention.' },
  },
  create: (ctx) => ({
    page(page) {
      const primaries = page.nodes.filter((node) => isPrimaryButton(node, ctx.options.className));

      if (primaries.length <= ctx.options.max) {
        return;
      }

      ctx.report({
        message: `${primaries.length} primary buttons on one page; keep at most ${ctx.options.max}`,
        nodeIds: primaries.map((node) => node.id),
      });
    },
  }),
});
