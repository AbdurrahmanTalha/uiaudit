import type { IRewrite, ITextUnit } from '@uiaudit/core';

export const rewriteFor = (unit: ITextUnit, after: string): IRewrite | undefined =>
  unit.locked || after === unit.text ? undefined : { before: unit.text, after };
