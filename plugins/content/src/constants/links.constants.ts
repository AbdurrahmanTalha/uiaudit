export const LINK_ROLES: ReadonlySet<string> = new Set(['link', 'nav']);

export const ACTION_ROLES: ReadonlySet<string> = new Set(['button', 'link']);

export const DESTINATION_ROLES: ReadonlySet<string> = new Set(['button', 'link', 'nav']);

export const VAGUE_LINK_TEXTS: readonly string[] = [
  'click here',
  'here',
  'click',
  'read more',
  'learn more',
  'more',
  'more info',
  'more information',
  'details',
  'find out more',
  'this link',
  'link',
  'go',
  'see more',
  'continue reading',
  'this page',
  'info',
  'click this',
];

export const GENERIC_LABEL_WORDS: ReadonlySet<string> = new Set([
  'continue',
  'go',
  'to',
  'view',
  'see',
  'open',
  'back',
  'next',
  'previous',
  'start',
  'get',
  'started',
  'click',
  'here',
  'read',
  'more',
  'learn',
  'show',
  'all',
  'the',
  'a',
  'an',
  'your',
  'my',
  'our',
  'now',
  'and',
  'of',
  'for',
  'page',
  'home',
  'find',
  'out',
  'about',
  'details',
  'this',
  'with',
  'on',
  'in',
  'at',
  'today',
  'latest',
  'new',
]);

export const RETURN_LABEL_WORDS: ReadonlySet<string> = new Set([
  'back',
  'home',
  'cancel',
  'previous',
  'return',
  'close',
  'go',
  'to',
  'the',
  'a',
  'homepage',
  'start',
]);

export const IGNORED_DESTINATION_PREFIXES: readonly string[] = ['javascript:', 'mailto:', 'tel:', 'data:'];

export const INDEX_FILE_PATTERN = /\/index\.html?$/i;

export const MAX_ACTION_LABEL_WORDS = 8;

export const FIELD_TAGS: ReadonlySet<string> = new Set(['input', 'textarea', 'select']);

export const UNLABELLED_INPUT_TYPES: ReadonlySet<string> = new Set([
  'hidden',
  'submit',
  'button',
  'reset',
  'image',
  'checkbox',
  'radio',
]);

export const LABELLING_ATTRIBUTES: readonly string[] = ['aria-label', 'aria-labelledby', 'title'];
