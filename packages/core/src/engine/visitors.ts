import type { ICompiledVisitors, IVisitorEntry, IVisitors, TVisitorFn } from '../types/index.js';
import { SITE_END_KEY } from '../constants/index.js';
import { isVisitorTarget, parseSelectorKey } from './selector-keys.js';

export const compileVisitors = (visitors: IVisitors): ICompiledVisitors => {
  const entries: IVisitorEntry[] = [];
  for (const [key, fn] of Object.entries(visitors)) {
    if (key === SITE_END_KEY || typeof fn !== 'function') continue;
    const parsed = isVisitorTarget(key) ? { target: key, filters: [] } : parseSelectorKey(key);
    entries.push({ target: parsed.target, filters: parsed.filters, fn: fn as TVisitorFn<any> });
  }
  const siteEnd = visitors.siteEnd;
  return siteEnd ? { entries, siteEnd } : { entries };
};
