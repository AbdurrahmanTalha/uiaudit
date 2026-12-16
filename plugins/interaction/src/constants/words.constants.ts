export const STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'to',
  'of',
  'and',
  'or',
  'for',
  'in',
  'on',
  'at',
  'by',
  'with',
  'your',
  'my',
  'our',
  'this',
  'that',
  'it',
  'is',
  'are',
  'be',
  'from',
  'up',
  'now',
  'here',
  'me',
  'you',
  'we',
  'page',
]);

export const GENERIC_ACTION_WORDS = new Set([
  'continue',
  'next',
  'go',
  'proceed',
  'submit',
  'ok',
  'okay',
  'done',
  'back',
  'start',
  'click',
  'open',
  'view',
  'more',
  'see',
]);

export const WORD_PATTERN = /[\p{L}\p{N}]+/gu;

export const MIN_STEM_LENGTH = 4;

export const MAX_LABEL_PREVIEW = 40;

export const STEM_SUFFIX_RULES: [RegExp, string][] = [
  [/ies$/, 'y'],
  [/ing$/, ''],
  [/ed$/, ''],
  [/s$/, ''],
];
