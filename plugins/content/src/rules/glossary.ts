import type { IPageSnapshot, ITextUnit, TGlossaryEntry } from '@uiaudit/core';
import { defineRule } from '@uiaudit/core';
import { CONTENT_CATEGORY } from '../constants/index';
import { escapeRegExp, isPrimaryPage, quoted, rewriteFor } from '../utils/index';

const avoidPattern = (avoided: string): RegExp => new RegExp(`\\b${escapeRegExp(avoided)}(?:s|es)?\\b`, 'gi');

const matchCase = (original: string, replacement: string): string =>
  /^\p{Lu}/u.test(original)
    ? replacement.charAt(0).toUpperCase() + replacement.slice(1)
    : replacement.charAt(0).toLowerCase() + replacement.slice(1);

const replaceAvoided = (text: string, avoided: string, term: string): string =>
  text.replace(avoidPattern(avoided), (found) => matchCase(found, term));

export const glossary = defineRule({
  meta: {
    id: 'content/glossary',
    category: CONTENT_CATEGORY,
    description: 'Use the house term from the glossary instead of the terms it says to avoid.',
    defaultSeverity: 'warning',
    scope: 'text',
    requires: ['context'],
    fixable: 'suggestion',
    docs: {
      why: 'Users learn one word for each thing. A different word makes them wonder if it is a different thing.',
      bad: '<button>Reserve</button> (glossary: Book, avoid Reserve)',
      good: '<button>Book</button>',
    },
  },
  create(ctx) {
    const entries: TGlossaryEntry[] = ctx.context?.glossary ?? [];

    const checkUnit = (unit: ITextUnit): void => {
      for (const entry of entries) {
        for (const avoided of entry.avoid) {
          const found = unit.text.match(avoidPattern(avoided));

          if (!found) {
            continue;
          }

          const rewrite = rewriteFor(unit, replaceAvoided(unit.text, avoided, entry.term));

          ctx.report({
            message: `${quoted(found[0])} is used instead of the house term ${quoted(entry.term)}`,
            textIds: [unit.id],
            fix: { kind: 'suggestion', text: `Use ${quoted(entry.term)}.` },
            key: `${entry.term}|${avoided}`,
            ...(rewrite ? { rewrite } : {}),
            data: { term: entry.term, avoided, found: found[0] },
          });
        }
      }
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
