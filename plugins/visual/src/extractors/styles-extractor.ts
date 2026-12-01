import { defineExtractor } from '@uiaudit/core';
import { STYLES_EXTRACTOR_ID } from '../constants/index.js';
import type { IStylesExtract } from '../types/index.js';

export function readRootVariables(): IStylesExtract {
  const rootSelectors = new Set([':root', 'html']);
  const names = new Set<string>();

  const collectFromRule = (rule: CSSRule): void => {
    if (rule instanceof CSSStyleRule) {
      const selectors = rule.selectorText.split(',').map((selector) => selector.trim());
      if (!selectors.some((selector) => rootSelectors.has(selector))) return;
      for (const property of Array.from(rule.style)) if (property.startsWith('--')) names.add(property);
      return;
    }
    if ('cssRules' in rule) for (const child of Array.from((rule as CSSGroupingRule).cssRules)) collectFromRule(child);
  };

  for (const sheet of Array.from(document.styleSheets)) {
    try {
      for (const rule of Array.from(sheet.cssRules)) collectFromRule(rule);
    } catch {
      continue;
    }
  }
  for (const property of Array.from(document.documentElement.style)) if (property.startsWith('--')) names.add(property);

  const computed = getComputedStyle(document.documentElement);
  const rootVariables: Record<string, string> = {};
  for (const name of names) {
    const value = computed.getPropertyValue(name).trim();
    if (value) rootVariables[name] = value;
  }
  return { rootVariables };
}

export const stylesExtractor = defineExtractor<IStylesExtract>({
  id: STYLES_EXTRACTOR_ID,
  version: 1,
  inPage: readRootVariables,
});
