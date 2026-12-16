import { defineRule } from '@uiaudit/core';
import { CONTENT_CATEGORY, FORMAT_KIND_LABELS, FORMAT_KINDS } from '../constants/index';
import type { IFormatMatch, TFormatKind, TFormatOptions } from '../types/index';
import { countBy, findFormatMatches, plural, primaryTextUnits, quoted, unique } from '../utils/index';
import { formatOptionsSchema } from '../validators/index';

const formatSummary = ([format, matches]: [string, IFormatMatch[]]): string =>
  `${quoted(matches[0]?.text ?? format)} (${format}, ${plural(matches.length, 'use')})`;

const byCount = (a: [string, IFormatMatch[]], b: [string, IFormatMatch[]]): number => b[1].length - a[1].length;

export const format = defineRule<TFormatOptions>({
  meta: {
    id: 'content/format',
    category: CONTENT_CATEGORY,
    description: 'Dates, times, prices and numbers should use one format across the site.',
    defaultSeverity: 'warning',
    scope: 'site',
    options: formatOptionsSchema,
    fixable: 'suggestion',
    docs: {
      why: 'Mixed formats slow readers down and can be misread, for example 06/07 as June or July.',
      bad: '<p>6 June 2025</p> … <p>06/06/2025</p>',
      good: '<p>6 June 2025</p> … <p>7 June 2025</p>',
    },
  },
  create(ctx) {
    const checkKind = (kind: TFormatKind, matches: IFormatMatch[]): void => {
      const formats = [...countBy(matches, (match) => match.format).entries()].sort(byCount);
      const preferred = ctx.options.preferred[kind] ?? (formats.length > 1 ? formats[0]?.[0] : undefined);
      const offending = matches.filter((match) => preferred !== undefined && match.format !== preferred);

      if (offending.length === 0) {
        return;
      }

      ctx.report({
        message: `${FORMAT_KIND_LABELS[kind]} use ${plural(formats.length, 'format')}: ${formats.map(formatSummary).join(', ')}`,
        textIds: unique(offending.map((match) => match.unitId)),
        pageIds: unique(offending.map((match) => match.pageId)),
        key: kind,
        fix: { kind: 'suggestion', text: `Use the ${preferred} format for every ${kind}.` },
        data: {
          kind,
          preferred,
          formats: formats.map(([name, group]) => ({
            format: name,
            count: group.length,
            example: group[0]?.text ?? '',
          })),
        },
      });
    };

    return {
      siteEnd() {
        const matches = primaryTextUnits(ctx.session).flatMap(findFormatMatches);

        for (const kind of FORMAT_KINDS) {
          checkKind(
            kind,
            matches.filter((match) => match.kind === kind),
          );
        }
      },
    };
  },
});
