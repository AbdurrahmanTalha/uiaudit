import type { IParsedSelectorKey, ISelectorFilter, TVisitorTarget } from '../types/index.js';

const TARGETS: readonly TVisitorTarget[] = ['node', 'text', 'page', 'flow'];
const KEY_PATTERN = /^(node|text|page|flow)((?:\[[^\]]+\])*)$/;
const FILTER_PATTERN = /\[([\w-]+)(?:=([^\]]*))?\]/g;

const parseFilter = (match: RegExpMatchArray): ISelectorFilter => ({
  key: match[1] as string,
  values: match[2] === undefined ? null : match[2].split('|').map((value) => value.trim().replace(/^["']|["']$/g, '')),
});

export const isVisitorTarget = (key: string): key is TVisitorTarget => (TARGETS as readonly string[]).includes(key);

export const parseSelectorKey = (key: string): IParsedSelectorKey => {
  const match = KEY_PATTERN.exec(key.replace(/\s+/g, ''));
  if (!match) throw new Error(`Unsupported visitor key '${key}'. Use forms like 'node[role=button]' or 'text[role=error|button]'.`);
  return { target: match[1] as TVisitorTarget, filters: [...(match[2] ?? '').matchAll(FILTER_PATTERN)].map(parseFilter) };
};

const readProperty = (subject: object, key: string): unknown => {
  const direct = (subject as Record<string, unknown>)[key];
  if (direct !== undefined && (typeof direct !== 'object' || direct === null)) return direct;
  const attrs = (subject as { attrs?: Record<string, string> }).attrs;
  return attrs?.[key];
};

const isPresent = (value: unknown): boolean => value !== undefined && value !== null && value !== false;

const filterMatches = (subject: object, filter: ISelectorFilter): boolean => {
  const value = readProperty(subject, filter.key);
  if (filter.values === null) return isPresent(value);
  return isPresent(value) && filter.values.includes(String(value));
};

export const selectorFiltersMatch = (subject: object, filters: readonly ISelectorFilter[]): boolean =>
  filters.every((filter) => filterMatches(subject, filter));
