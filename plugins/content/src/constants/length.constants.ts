import type { TLengthLimit } from '../types/index.js';

export const DEFAULT_LENGTH_LIMITS: Record<string, TLengthLimit> = {
  button: { words: 4 },
  nav: { words: 3 },
  heading: { words: 8 },
  title: { words: 10 },
  label: { words: 6 },
  placeholder: { words: 6 },
  link: { words: 10 },
  error: { sentences: 2 },
  helper: { sentences: 3 },
};
