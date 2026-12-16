import type { TGlossaryEntry, TProductContext } from '@uiaudit/core';
import { defineRule } from '@uiaudit/core';
import { COMMON_ABBREVIATIONS, CONTENT_CATEGORY, SITE_INDEX_ANALYZER_ID } from '../constants/index';
import type {
  IAbbreviationDefinition,
  ISiteIndex,
  ITermOccurrence,
  TUndefinedAbbreviationOptions,
} from '../types/index';
import { countBy, normalizeAbbreviation, quoted } from '../utils/index';
import { undefinedAbbreviationOptionsSchema } from '../validators/index';
import { isBefore } from './term-variants/index';

const glossaryEntryOf = (context: TProductContext | null, norm: string): TGlossaryEntry | undefined =>
  (context?.glossary ?? []).find(
    (entry) => entry.abbreviation !== undefined && normalizeAbbreviation(entry.abbreviation) === norm,
  );

const expansionOf = (index: ISiteIndex, entry: TGlossaryEntry | undefined, norm: string): string | undefined =>
  entry?.term ?? index.definitions.find((definition) => definition.abbreviationNorm === norm)?.phrase;

const isDefinedBefore = (definitions: IAbbreviationDefinition[], occurrence: ITermOccurrence): boolean =>
  definitions.some(
    (definition) =>
      definition.pageId === occurrence.pageId &&
      definition.abbreviationNorm === occurrence.norm &&
      !isBefore(occurrence, definition),
  );

const definitionFix = (abbreviation: string, expansion: string | undefined): string =>
  expansion
    ? `Write ${quoted(`${expansion} (${abbreviation})`)} the first time it appears on this page.`
    : `Write the full term followed by ${quoted(`(${abbreviation})`)} the first time it appears on this page.`;

export const undefinedAbbreviation = defineRule<TUndefinedAbbreviationOptions>({
  meta: {
    id: 'content/undefined-abbreviation',
    category: CONTENT_CATEGORY,
    description: 'Define an abbreviation on the page before using it on its own.',
    defaultSeverity: 'warning',
    scope: 'page',
    options: undefinedAbbreviationOptionsSchema,
    uses: [SITE_INDEX_ANALYZER_ID],
    fixable: 'suggestion',
    docs: {
      why: 'Readers who arrive on a page directly may not know what an abbreviation stands for.',
      bad: '<p>Check the OB before your shift.</p>',
      good: '<p>Check the Operation bulletin (OB) before your shift.</p>',
    },
  },
  create(ctx) {
    const allowed = new Set([...COMMON_ABBREVIATIONS, ...ctx.options.allow.map(normalizeAbbreviation)]);

    const reportOccurrence = (index: ISiteIndex, occurrence: ITermOccurrence): void => {
      const entry = glossaryEntryOf(ctx.context, occurrence.norm);

      if (entry?.abbreviationPolicy === 'allowed') {
        return;
      }

      const never = entry?.abbreviationPolicy === 'never';

      if (!never && isDefinedBefore(index.definitions, occurrence)) {
        return;
      }

      const expansion = expansionOf(index, entry, occurrence.norm);

      ctx.report({
        message: never
          ? `${quoted(occurrence.text)} should not be used; write ${quoted(expansion ?? 'the full term')} instead`
          : `${quoted(occurrence.text)} is used on ${occurrence.pageId} before it is defined`,
        textIds: [occurrence.unitId],
        pageIds: [occurrence.pageId],
        key: occurrence.norm,
        fix: {
          kind: 'suggestion',
          text: never
            ? `Replace ${quoted(occurrence.text)} with ${quoted(expansion ?? 'the full term')}.`
            : definitionFix(occurrence.text, expansion),
        },
        data: { abbreviation: occurrence.norm, expansion: expansion ?? null },
      });
    };

    return {
      siteEnd() {
        const index = ctx.analysis<ISiteIndex>(SITE_INDEX_ANALYZER_ID);

        const occurrences = Object.values(index.terms)
          .flat()
          .filter((occurrence) => occurrence.kind === 'abbreviation' && !allowed.has(occurrence.norm));

        for (const group of countBy(occurrences, (occurrence) => `${occurrence.pageId}|${occurrence.norm}`).values()) {
          const first = [...group].sort((a, b) => (isBefore(a, b) ? -1 : 1))[0];

          if (first) {
            reportOccurrence(index, first);
          }
        }
      },
    };
  },
});
