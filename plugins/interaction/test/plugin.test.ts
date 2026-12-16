import interactionPlugin, { INTERACTION_PREFIXES, RECOMMENDED_PRESET } from '@uiaudit/plugin-interaction';
import { describe, expect, it } from 'vitest';

describe('interaction plugin', () => {
  const ruleIds = (interactionPlugin.rules ?? []).map((rule) => rule.meta.id);

  it('owns the interaction prefixes', () => {
    expect(interactionPlugin.prefixes).toEqual(INTERACTION_PREFIXES);

    for (const id of ruleIds) {
      expect(INTERACTION_PREFIXES).toContain(id.split('/')[0]);
    }
  });

  it('ships every rule in the recommended preset', () => {
    expect(Object.keys(interactionPlugin.presets?.recommended?.rules ?? {}).sort()).toEqual([...ruleIds].sort());
    expect(interactionPlugin.presets?.recommended).toBe(RECOMMENDED_PRESET);
  });

  it('documents every rule', () => {
    for (const rule of interactionPlugin.rules ?? []) {
      expect(rule.meta.docs.why.length).toBeGreaterThan(10);
    }
  });
});
