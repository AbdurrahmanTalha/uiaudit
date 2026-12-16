import type { IPageSnapshot } from '@uiaudit/core';
import { defineRule } from '@uiaudit/core';
import {
  CONTENT_CATEGORY,
  DEFAULT_READING_LEVEL,
  PAGE_MIN_WORDS,
  READABILITY_ANALYZER_ID,
  READABILITY_DETAILS,
  READABILITY_DOCS_URL,
} from '../constants/index';
import type { IReadabilityAnalysis, TReadabilityOptions } from '../types/index';
import { isPrimaryPage } from '../utils/index';
import { readabilityOptionsSchema } from '../validators/index';

const isEnglish = (locale: string | undefined): boolean =>
  locale === undefined || locale.toLowerCase().startsWith('en');

export const readability = defineRule<TReadabilityOptions>({
  meta: {
    id: 'content/readability',
    category: CONTENT_CATEGORY,
    description: "Text should not be harder to read than the audience's reading level.",
    defaultSeverity: 'warning',
    scope: 'page',
    options: readabilityOptionsSchema,
    uses: [READABILITY_ANALYZER_ID],
    fixable: 'suggestion',
    docs: {
      why: 'Text above the reading level of the audience is skipped, misread or abandoned.',
      bad: '<p>Appointments necessitate confirmation utilising the electronic correspondence previously transmitted.</p>',
      good: '<p>Please confirm your appointment using the email we sent you.</p>',
      details: READABILITY_DETAILS,
      url: READABILITY_DOCS_URL,
    },
  },
  create(ctx) {
    const target = ctx.options.target ?? ctx.context?.audience.readingLevel ?? DEFAULT_READING_LEVEL;
    const limit = target + ctx.options.tolerance;
    const englishOnly = isEnglish(ctx.context?.audience.locale);

    const checkPage = (page: IPageSnapshot, analysis: IReadabilityAnalysis): void => {
      for (const unit of page.text) {
        const stats = analysis.units[unit.id];

        if (!stats || stats.words < ctx.options.minWords || stats.grade <= limit) {
          continue;
        }

        ctx.report({
          message: `Reading grade ${stats.grade} is above the target of ${target}`,
          textIds: [unit.id],
          fix: { kind: 'suggestion', text: 'Use shorter sentences and everyday words.' },
          data: { grade: stats.grade, target, words: stats.words, sentences: stats.sentences },
        });
      }

      const pageStats = analysis.pages[page.pageId];

      if (!ctx.options.page || !pageStats || pageStats.words < PAGE_MIN_WORDS || pageStats.grade <= limit) {
        return;
      }

      ctx.report({
        message: `The page reads at grade ${pageStats.grade}, above the target of ${target}`,
        pageIds: [page.pageId],
        key: 'page',
        fix: { kind: 'suggestion', text: 'Simplify the longest paragraphs first.' },
        data: { grade: pageStats.grade, target, words: pageStats.words },
      });
    };

    return {
      page(page: IPageSnapshot) {
        if (englishOnly && isPrimaryPage(ctx.session, page)) {
          checkPage(page, ctx.analysis<IReadabilityAnalysis>(READABILITY_ANALYZER_ID));
        }
      },
    };
  },
});
