import { defineRule } from '@uiaudit/core';

export const missingH1 = defineRule({
  meta: {
    id: 'acme/missing-h1',
    category: 'content',
    description: 'Each page has an h1',
    defaultSeverity: 'error',
    scope: 'page',
    docs: { why: 'The h1 tells users where they are.' },
  },
  create: (ctx) => ({
    page(page) {
      if (!page.nodes.some((node) => node.tag === 'h1')) {
        ctx.report({ message: `Page '${page.pageId}' has no h1` });
      }
    },
  }),
});
