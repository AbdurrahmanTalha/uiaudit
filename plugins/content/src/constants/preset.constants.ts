import type { IPreset } from '@uiaudit/core';

export const RECOMMENDED_PRESET: IPreset = {
  rules: {
    'content/term-variants': 'error',
    'content/glossary': 'warn',
    'content/undefined-abbreviation': 'warn',
    'content/action-label-drift': 'warn',
    'content/readability': 'warn',
    'content/length': 'warn',
    'content/vague-link': 'warn',
    'content/label-destination': 'warn',
    'content/placeholder-label': 'warn',
    'content/casing': 'warn',
    'content/format': 'warn',
    'content/missing-info': 'error',
    'content/inclusive': 'warn',
  },
};
