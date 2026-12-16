import type { IPageSnapshot, ITextUnit, TProductContext, TTextCase } from '@uiaudit/core';
import { defineRule, voicePolicyFromContext } from '@uiaudit/core';
import { BUTTON_CASE_ROLES, CASE_NAMES, CONTENT_CATEGORY, HEADING_CASE_ROLES } from '../constants/index';
import type { TCasingOptions } from '../types/index';
import { applyCase, breaksCase, isPrimaryPage, quoted, rewriteFor } from '../utils/index';
import { casingOptionsSchema } from '../validators/index';

const capitalizedWordsOf = (text: string): string[] =>
  text
    .split(/\s+/)
    .filter((word) => /^\p{Lu}/u.test(word))
    .map((word) => word.toLowerCase());

const allowedWords = (context: TProductContext | null, properNouns: string[]): Set<string> =>
  new Set(
    [context?.product.name ?? '', ...(context?.glossary ?? []).map((entry) => entry.term), ...properNouns].flatMap(
      capitalizedWordsOf,
    ),
  );

export const casing = defineRule<TCasingOptions>({
  meta: {
    id: 'content/casing',
    category: CONTENT_CATEGORY,
    description: 'Buttons and headings should follow the casing set by the voice rules.',
    defaultSeverity: 'warning',
    scope: 'text',
    options: casingOptionsSchema,
    requires: ['context'],
    fixable: 'suggestion',
    docs: {
      why: 'Mixed casing looks careless and makes the interface harder to scan.',
      bad: '<button>Book An Appointment</button> (voice: sentence case for buttons)',
      good: '<button>Book an appointment</button>',
    },
  },
  create(ctx) {
    const policy = voicePolicyFromContext(ctx.context);
    const buttonCase = ctx.options.button ?? policy.buttonCase;
    const headingCase = ctx.options.heading ?? policy.headingCase;
    const allowed = allowedWords(ctx.context, ctx.options.properNouns);

    const expectedFor = (unit: ITextUnit): TTextCase | undefined => {
      if (BUTTON_CASE_ROLES.has(unit.role)) {
        return buttonCase;
      }

      return HEADING_CASE_ROLES.has(unit.role) ? headingCase : undefined;
    };

    const checkUnit = (unit: ITextUnit): void => {
      const expected = expectedFor(unit);

      if (!expected || !breaksCase(unit.text, expected, allowed)) {
        return;
      }

      const rewrite = rewriteFor(unit, applyCase(unit.text, expected, allowed));

      ctx.report({
        message: `${unit.role === 'button' ? 'Button' : 'Heading'} ${quoted(unit.text)} should use ${CASE_NAMES[expected]}`,
        textIds: [unit.id],
        fix: { kind: 'suggestion', text: `Write it in ${CASE_NAMES[expected]}.` },
        ...(rewrite ? { rewrite } : {}),
        data: { expected, role: unit.role },
      });
    };

    return {
      page(page: IPageSnapshot) {
        if ((buttonCase || headingCase) && isPrimaryPage(ctx.session, page)) {
          page.text.forEach(checkUnit);
        }
      },
    };
  },
});
