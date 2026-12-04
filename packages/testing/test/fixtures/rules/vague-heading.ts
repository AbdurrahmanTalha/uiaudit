import { defineRule } from '@uiaudit/core';
import { headingSummarySchema } from '../validators/index.js';

export const vagueHeading = defineRule({
  meta: {
    id: 'acme/vague-heading',
    category: 'content',
    description: 'Headings say what the page is for',
    defaultSeverity: 'warning',
    scope: 'page',
    requires: ['llm'],
    ai: true,
    docs: { why: 'Vague headings slow users down.' },
  },
  create: (ctx) => ({
    async page(page) {
      const heading = page.nodes.find((node) => node.tag === 'h1');
      if (!heading || !ctx.llm) return;
      const { value } = await ctx.llm.structured(headingSummarySchema, {
        prompt: `Is the heading "${heading.text}" clear?`,
        cacheKey: `summary:${page.pageId}`,
      });
      if (value.verdict === 'vague') ctx.report({ message: `Vague heading: ${value.reason}`, nodeIds: [heading.id] });
    },
  }),
});
