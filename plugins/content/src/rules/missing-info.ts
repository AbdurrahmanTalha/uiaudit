import type { IPageSnapshot, TPageDef } from '@uiaudit/core';
import { defineRule } from '@uiaudit/core';
import { CONTENT_CATEGORY } from '../constants/index';
import { displayPath, isInfoPresent, isPrimaryPage, pageTextOf, quoted } from '../utils/index';

const matchesPage = (definition: TPageDef, page: IPageSnapshot): boolean =>
  definition.id === page.pageId ||
  displayPath(definition.url) === displayPath(page.url) ||
  page.url.endsWith(definition.url);

export const missingInfo = defineRule({
  meta: {
    id: 'content/missing-info',
    category: CONTENT_CATEGORY,
    description: 'Each page shows the information the context says it must show.',
    defaultSeverity: 'error',
    scope: 'page',
    requires: ['context'],
    fixable: 'suggestion',
    docs: {
      why: 'Users cannot decide or confirm without key facts such as the price, date or address.',
      bad: 'confirm page (mustShow: price) without any price',
      good: 'confirm page showing "Total: £40"',
    },
  },
  create(ctx) {
    const definitions = ctx.context?.pages ?? [];

    return {
      page(page: IPageSnapshot) {
        if (!isPrimaryPage(ctx.session, page)) {
          return;
        }

        const definition = definitions.find((candidate) => matchesPage(candidate, page));

        if (!definition) {
          return;
        }

        const text = pageTextOf(page);

        for (const item of definition.mustShow.filter((required) => !isInfoPresent(required, text))) {
          ctx.report({
            message: `${quoted(item)} is not shown on ${page.pageId}`,
            pageIds: [page.pageId],
            key: item,
            fix: { kind: 'suggestion', text: `Show the ${item} on this page.` },
            data: { item, pageId: page.pageId },
          });
        }
      },
    };
  },
});
