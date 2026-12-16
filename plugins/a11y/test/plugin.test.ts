import a11yPlugin, { A11Y_PREFIX, AXE_TARGETS_EXTRACTOR_ID } from '@uiaudit/plugin-a11y';
import { describe, expect, it } from 'vitest';

describe('a11y plugin', () => {
  const ruleIds = (a11yPlugin.rules ?? []).map((rule) => rule.meta.id);

  it('owns the a11y prefix for every rule', () => {
    expect(a11yPlugin.prefixes).toEqual([A11Y_PREFIX]);

    for (const id of ruleIds) {
      expect(id.startsWith(`${A11Y_PREFIX}/`)).toBe(true);
    }
  });

  it('ships every rule in the recommended preset', () => {
    expect(Object.keys(a11yPlugin.presets?.recommended?.rules ?? {}).sort()).toEqual([...ruleIds].sort());
  });

  it('registers the axe target extractor', () => {
    expect((a11yPlugin.extractors ?? []).map((extractor) => extractor.id)).toEqual([AXE_TARGETS_EXTRACTOR_ID]);
  });
});
