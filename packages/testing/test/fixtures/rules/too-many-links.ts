import { API_VERSION, defineAnalyzer, definePlugin, defineRule } from '@uiaudit/core';
import { LINK_COUNTS_ANALYZER_ID } from '../constants/index';
import type { TLinkCounts } from '../types/index';

export const linkCountsAnalyzer = defineAnalyzer<TLinkCounts>({
  id: LINK_COUNTS_ANALYZER_ID,
  run: (session) =>
    Object.fromEntries(
      session.pages.map((page) => [page.pageId, page.nodes.filter((node) => node.tag === 'a').length]),
    ),
});

export const linkCountsPlugin = definePlugin({
  name: 'acme-analyzers',
  apiVersion: API_VERSION,
  prefixes: ['acme-analyzers'],
  analyzers: [linkCountsAnalyzer],
});

export const tooManyLinks = defineRule({
  meta: {
    id: 'acme/too-many-links',
    category: 'physical',
    description: 'Pages keep their link count small',
    defaultSeverity: 'info',
    scope: 'page',
    uses: [LINK_COUNTS_ANALYZER_ID],
    docs: { why: 'Too many links dilute the main path.' },
  },
  create: (ctx) => ({
    page(page) {
      const count = ctx.analysis<TLinkCounts>(LINK_COUNTS_ANALYZER_ID)[page.pageId] ?? 0;

      if (count > 2) {
        ctx.report({ message: `${count} links on '${page.pageId}'` });
      }
    },
  }),
});
