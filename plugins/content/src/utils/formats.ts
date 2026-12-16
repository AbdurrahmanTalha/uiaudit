import type { ITextUnit } from '@uiaudit/core';
import { BLANKED_FOR_NUMBERS, FORMAT_KINDS, FORMAT_PATTERNS } from '../constants/index';
import type { IFormatMatch, IFormatSpan, TFormatKind } from '../types/index';

const overlapsAny = (span: IFormatSpan, taken: readonly IFormatSpan[]): boolean =>
  taken.some((other) => span.start < other.end && other.start < span.end);

const spansOf = (text: string, kind: TFormatKind): IFormatSpan[] => {
  const taken: IFormatSpan[] = [];

  for (const format of FORMAT_PATTERNS[kind]) {
    for (const match of text.matchAll(format.pattern)) {
      const start = match.index ?? 0;
      const span = { start, end: start + match[0].length, format: format.name, text: match[0].trim() };

      if (!overlapsAny(span, taken)) {
        taken.push(span);
      }
    }
  }

  return taken;
};

const blankSpans = (text: string, spans: readonly IFormatSpan[]): string =>
  spans.reduce(
    (current, span) => current.slice(0, span.start) + ' '.repeat(span.end - span.start) + current.slice(span.end),
    text,
  );

const textForKind = (text: string, kind: TFormatKind): string =>
  kind === 'number'
    ? blankSpans(
        text,
        BLANKED_FOR_NUMBERS.flatMap((blanked) => spansOf(text, blanked)),
      )
    : text;

export const findFormatMatches = (unit: ITextUnit): IFormatMatch[] =>
  FORMAT_KINDS.flatMap((kind) =>
    spansOf(textForKind(unit.text, kind), kind).map((span) => ({
      kind,
      format: span.format,
      text: span.text,
      unitId: unit.id,
      pageId: unit.pageId,
    })),
  );
