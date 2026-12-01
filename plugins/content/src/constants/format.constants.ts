import type { IFormatPattern, TFormatKind } from '../types/index.js';

const MONTH = '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)';

export const DATE_FORMATS: readonly IFormatPattern[] = [
  { name: 'iso', pattern: /\b\d{4}-\d{2}-\d{2}\b/g },
  { name: 'numeric-slash', pattern: /\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g },
  { name: 'numeric-dot', pattern: /\b\d{1,2}\.\d{1,2}\.\d{2,4}\b/g },
  { name: 'day-month', pattern: new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)?\\s+${MONTH}\\b(?:\\s+\\d{4})?`, 'g') },
  { name: 'month-day', pattern: new RegExp(`\\b${MONTH}\\s+\\d{1,2}(?:st|nd|rd|th)?\\b(?:,?\\s+\\d{4})?`, 'g') },
];

export const TIME_FORMATS: readonly IFormatPattern[] = [
  { name: '12h-dotted', pattern: /\b\d{1,2}(?::\d{2})?\s?[ap]\.m\./gi },
  { name: '12h-upper', pattern: /\b\d{1,2}(?::\d{2})?\s?(?:AM|PM)\b/g },
  { name: '12h-lower', pattern: /\b\d{1,2}(?::\d{2})?\s?(?:am|pm)\b/g },
  { name: '24h', pattern: /\b(?:[01]?\d|2[0-3]):[0-5]\d\b(?!\s?[AaPp]\.?[Mm])/g },
];

export const PRICE_FORMATS: readonly IFormatPattern[] = [
  { name: 'code', pattern: /\b(?:GBP|USD|EUR|JPY|AUD|CAD)\s?\d[\d,.]*|\b\d[\d,.]*\s?(?:GBP|USD|EUR|JPY|AUD|CAD)\b/g },
  { name: 'symbol-prefix', pattern: /[£$€¥]\s?\d[\d,.]*/g },
  { name: 'symbol-suffix', pattern: /\b\d[\d,.]*\s?[£$€¥]/g },
];

export const NUMBER_FORMATS: readonly IFormatPattern[] = [
  { name: 'comma', pattern: /\b\d{1,3}(?:,\d{3})+(?:\.\d+)?\b/g },
  { name: 'space', pattern: /\b\d{1,3}(?:[   ]\d{3})+\b/g },
  { name: 'dot', pattern: /\b\d{1,3}(?:\.\d{3})+\b(?![.,]\d)/g },
  { name: 'plain', pattern: /\b(?!(?:19|20)\d{2}\b)\d{4,}\b/g },
];

export const FORMAT_PATTERNS: Record<TFormatKind, readonly IFormatPattern[]> = {
  date: DATE_FORMATS,
  time: TIME_FORMATS,
  price: PRICE_FORMATS,
  number: NUMBER_FORMATS,
};

export const FORMAT_KIND_LABELS: Record<TFormatKind, string> = {
  date: 'Dates',
  time: 'Times',
  price: 'Prices',
  number: 'Numbers',
};

export const FORMAT_KINDS: readonly TFormatKind[] = ['date', 'time', 'price', 'number'];

export const BLANKED_FOR_NUMBERS: readonly TFormatKind[] = ['date', 'time'];
