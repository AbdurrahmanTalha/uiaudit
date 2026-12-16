import type { INodeStyles } from '@uiaudit/core';
import type { TStyleKey } from '../types/index';

export const diffStyles = (base: INodeStyles, next: INodeStyles): Partial<INodeStyles> => {
  const changed: Partial<Record<TStyleKey, unknown>> = {};

  for (const key of Object.keys(next) as TStyleKey[]) {
    if (JSON.stringify(base[key]) !== JSON.stringify(next[key])) {
      changed[key] = next[key];
    }
  }

  return changed as Partial<INodeStyles>;
};
