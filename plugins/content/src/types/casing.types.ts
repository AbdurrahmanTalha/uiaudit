import type { TTextCase } from '@uiaudit/core';

export interface ICasingTarget {
  expected: TTextCase;
  roleLabel: string;
}

export interface ICasingAllowance {
  words: ReadonlySet<string>;
}
