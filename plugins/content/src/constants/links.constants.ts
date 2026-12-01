export const LINK_ROLES: ReadonlySet<string> = new Set(['link', 'nav']);

export const ACTION_ROLES: ReadonlySet<string> = new Set(['button', 'link']);

export const DESTINATION_ROLES: ReadonlySet<string> = new Set(['button', 'link', 'nav']);

export const VAGUE_LINK_TEXTS: readonly string[] = [
  'click here', 'here', 'click', 'read more', 'learn more', 'more', 'more info', 'more information', 'details',
  'find out more', 'this link', 'link', 'go', 'see more', 'continue reading', 'this page', 'info', 'click this',
];

export const GENERIC_LABEL_WORDS: ReadonlySet<string> = new Set([
  'continue', 'go', 'to', 'view', 'see', 'open', 'back', 'next', 'previous', 'start', 'get', 'started', 'click',
  'here', 'read', 'more', 'learn', 'show', 'all', 'the', 'a', 'an', 'your', 'my', 'our', 'now', 'and', 'of', 'for',
  'page', 'find', 'out', 'about', 'details', 'this', 'with', 'on', 'in', 'at', 'today', 'latest', 'new',
]);

export const IGNORED_DESTINATION_PREFIXES: readonly string[] = ['javascript:', 'mailto:', 'tel:', 'data:'];

export const INDEX_FILE_PATTERN = /\/index\.html?$/i;
