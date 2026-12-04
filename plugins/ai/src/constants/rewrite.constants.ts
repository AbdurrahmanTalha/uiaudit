import type { TTextRole } from '@uiaudit/core';

export const ROLE_WORD_LIMITS: Record<TTextRole, number> = {
  title: 12,
  heading: 12,
  body: 60,
  button: 5,
  link: 8,
  nav: 4,
  label: 6,
  placeholder: 8,
  helper: 25,
  error: 25,
  'empty-state': 40,
  alt: 20,
  tooltip: 20,
};

export const PRICE_PATTERN = /[£$€¥]\s?\d[\d,]*(?:\.\d+)?|\d[\d,]*(?:\.\d+)?\s?(?:USD|EUR|GBP|JPY)\b/g;
export const NUMBER_PATTERN = /\d[\d,]*(?:\.\d+)?/g;
export const MONTH_NAMES = 'January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec';
export const WEEKDAY_NAMES = 'Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday';
export const DATE_PATTERNS: RegExp[] = [
  new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:${MONTH_NAMES})\\b`, 'gi'),
  new RegExp(`\\b(?:${MONTH_NAMES})\\s+\\d{1,2}(?:st|nd|rd|th)?\\b`, 'gi'),
  new RegExp(`\\b(?:${WEEKDAY_NAMES})\\b`, 'gi'),
  /\b\d{4}-\d{2}-\d{2}\b/g,
  /\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g,
];
export const CAPITALISED_WORD_PATTERN = /^[A-Z][a-z]+$/;
export const SENTENCE_SPLIT_PATTERN = /[.!?]+(?:\s|$)/;
export const WORD_PATTERN = /[A-Za-z0-9'’-]+/g;
export const VOWEL_GROUP_PATTERN = /[aeiouy]+/g;
export const SILENT_E_PATTERN = /(?:[^laeiouy]es|ed|[^laeiouy]e)$/;
export const LEADING_Y_PATTERN = /^y/;
export const FLESCH_SENTENCE_WEIGHT = 0.39;
export const FLESCH_SYLLABLE_WEIGHT = 11.8;
export const FLESCH_OFFSET = 15.59;
export const MIN_WORDS_FOR_READING_LEVEL = 5;
