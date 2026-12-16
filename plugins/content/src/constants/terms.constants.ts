export const STOP_WORDS: ReadonlySet<string> = new Set([
  'of',
  'the',
  'and',
  'for',
  'to',
  'a',
  'an',
  '&',
  'in',
  'on',
  'at',
  'by',
  'with',
]);

export const ABBREVIATION_PATTERN = /\b([A-Z]{2,6})(s?)\b/g;

export const DEFINITION_PATTERN = /([A-Za-z][\w'-]*(?:\s+[A-Za-z][\w'-]*){0,7})\s*\(\s*([A-Z]{2,6})s?\s*\)/g;

export const REVERSE_DEFINITION_PATTERN = /\b([A-Z]{2,6})s?\s*\(\s*([A-Za-z][\w'-]*(?:\s+[A-Za-z][\w'-]*){1,7})\s*\)/g;

export const MAX_PHRASE_WORDS = 4;

export const MAX_DEFINITION_WORDS = 8;

export const UPPERCASE_TEXT_RATIO = 0.6;

export const DASH_PATTERN = /[‐-―−]/g;

export const EDGE_PUNCTUATION_PATTERN = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;

export const POSSESSIVE_SUFFIX_PATTERN = /['’]s$/i;

export const EXCLUDED_NOUN_TAGS: readonly string[] = [
  'Pronoun',
  'Possessive',
  'Acronym',
  'Value',
  'Url',
  'Email',
  'PhoneNumber',
  'HashTag',
  'AtMention',
  'Determiner',
];

export const ACTION_VERBS: ReadonlySet<string> = new Set([
  'view',
  'see',
  'open',
  'read',
  'check',
  'add',
  'edit',
  'create',
  'manage',
  'go',
  'get',
  'show',
  'download',
  'upload',
  'delete',
  'remove',
  'update',
  'start',
  'find',
  'browse',
  'explore',
  'select',
  'choose',
  'submit',
  'save',
  'cancel',
  'close',
  'print',
  'share',
  'search',
  'visit',
  'contact',
  'review',
  'change',
]);

export const ACTIONABLE_ROLES: ReadonlySet<string> = new Set(['button', 'link', 'nav']);

export const GENERIC_TERMS: ReadonlySet<string> = new Set([
  'home',
  'menu',
  'page',
  'link',
  'here',
  'more',
  'site',
  'info',
  'information',
  'detail',
  'details',
  'today',
  'now',
  'everything',
  'way',
  'thing',
  'item',
  'option',
  'back',
  'next',
]);

export const EMPTY_WORD_SET: ReadonlySet<string> = new Set();

export const FILLER_WORDS: ReadonlySet<string> = new Set(['the', 'a', 'an', 'of', 'and', 'or']);

export const ABBREVIATION_FREE_ROLES: ReadonlySet<string> = new Set(['placeholder']);

export const FORMAT_TOKEN_NEIGHBOURS: ReadonlySet<string> = new Set(['/']);
