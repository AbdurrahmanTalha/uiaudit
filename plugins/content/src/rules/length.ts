import type { IPageSnapshot, ITextUnit } from '@uiaudit/core';
import { defineRule } from '@uiaudit/core';
import { CONTENT_CATEGORY, DEFAULT_LENGTH_LIMITS } from '../constants/index';
import type { TLengthLimit, TLengthOptions } from '../types/index';
import { isPrimaryPage, plural, sentenceCount, wordsOf } from '../utils/index';
import { lengthOptionsSchema } from '../validators/index';

const overLimitMessage = (unit: ITextUnit, limit: TLengthLimit): string | null => {
  const words = wordsOf(unit.text).length;

  if (limit.words !== undefined && words > limit.words) {
    return `This ${unit.role} has ${plural(words, 'word')} (limit ${limit.words})`;
  }

  const sentences = sentenceCount(unit.text);

  if (limit.sentences !== undefined && sentences > limit.sentences) {
    return `This ${unit.role} has ${plural(sentences, 'sentence')} (limit ${limit.sentences})`;
  }

  return null;
};

export const length = defineRule<TLengthOptions>({
  meta: {
    id: 'content/length',
    category: CONTENT_CATEGORY,
    description: 'Text should stay within the word or sentence limit for its role.',
    defaultSeverity: 'warning',
    scope: 'text',
    options: lengthOptionsSchema,
    fixable: 'suggestion',
    docs: {
      why: 'Long buttons, headings and errors are scanned less and understood more slowly.',
      bad: '<button>Click here to continue to the next step</button>',
      good: '<button>Continue</button>',
    },
  },
  create(ctx) {
    const limits: Record<string, TLengthLimit> = { ...DEFAULT_LENGTH_LIMITS, ...ctx.options.limits };

    const checkUnit = (unit: ITextUnit): void => {
      const limit = limits[unit.role];
      const message = limit ? overLimitMessage(unit, limit) : null;

      if (!limit || !message) {
        return;
      }

      ctx.report({
        message,
        textIds: [unit.id],
        fix: { kind: 'suggestion', text: `Shorten this ${unit.role} to fit the limit.` },
        data: { role: unit.role, words: wordsOf(unit.text).length, sentences: sentenceCount(unit.text), limit },
      });
    };

    return {
      page(page: IPageSnapshot) {
        if (isPrimaryPage(ctx.session, page)) {
          page.text.forEach(checkUnit);
        }
      },
    };
  },
});
