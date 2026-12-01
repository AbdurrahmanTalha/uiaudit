import type { TOccurrenceProblem } from '../types/index.js';

export const NAVIGATION_ROLES: ReadonlySet<string> = new Set(['nav']);

export const TITLE_ROLES: ReadonlySet<string> = new Set(['title']);

export const ESCALATING_PROBLEMS: ReadonlySet<TOccurrenceProblem> = new Set(['in-navigation', 'in-title']);

export const PROBLEM_LABELS: Record<TOccurrenceProblem, string> = {
  'in-navigation': 'in the navigation',
  'in-title': 'in a page title',
  'before-full-term': 'before the full term appears on the page',
  'undefined-abbreviation': 'never defined on that page',
  'abbreviation-never': 'an abbreviation the glossary does not allow',
  variant: 'a different name for the same thing',
};
