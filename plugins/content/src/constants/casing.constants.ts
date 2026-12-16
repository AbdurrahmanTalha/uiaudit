export const MINOR_TITLE_WORDS: ReadonlySet<string> = new Set([
  'a',
  'an',
  'the',
  'and',
  'but',
  'or',
  'for',
  'nor',
  'on',
  'at',
  'to',
  'by',
  'of',
  'in',
  'with',
  'as',
  'via',
  'per',
  'vs',
]);

export const CALENDAR_WORDS: ReadonlySet<string> = new Set([
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
  'i',
]);

export const HEADING_CASE_ROLES: ReadonlySet<string> = new Set(['heading', 'title']);

export const BUTTON_CASE_ROLES: ReadonlySet<string> = new Set(['button']);

export const CASE_NAMES: Record<'sentence' | 'title' | 'upper', string> = {
  sentence: 'sentence case',
  title: 'title case',
  upper: 'upper case',
};
