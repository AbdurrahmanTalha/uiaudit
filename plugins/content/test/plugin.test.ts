import contentPlugin, { casing, glossary, RECOMMENDED_PRESET } from '@uiaudit/plugin-content';
import { closeTestHarness, runRuleCase } from '@uiaudit/testing';
import { afterAll, describe, expect, it } from 'vitest';
import { BOOKING_GLOSSARY_CONTEXT, fixturePage, SENTENCE_CASE_CONTEXT } from './fixtures/index';

const contentRules = contentPlugin.rules ?? [];

afterAll(() => closeTestHarness());

describe('content plugin', () => {
  it('exposes every rule, the analyzers and a complete recommended preset', () => {
    expect(contentPlugin.prefixes).toEqual(['content']);
    expect(contentPlugin.analyzers?.map((analyzer) => analyzer.id)).toEqual(['site-index', 'concepts', 'readability']);
    expect(Object.keys(RECOMMENDED_PRESET.rules).sort()).toEqual(contentRules.map((rule) => rule.meta.id).sort());
    expect(contentPlugin.presets?.recommended).toBe(RECOMMENDED_PRESET);
  });

  it('declares context for rules that need it', () => {
    const needingContext = contentRules
      .filter((rule) => rule.meta.requires?.includes('context'))
      .map((rule) => rule.meta.id);

    expect(needingContext.sort()).toEqual(['content/casing', 'content/glossary', 'content/missing-info']);
  });
});

describe('rewrites', () => {
  it('offers a rewrite for unlocked text', async () => {
    const issues = await runRuleCase({
      rule: glossary,
      testCase: { html: '<p>Reserve a visit today.</p>', context: BOOKING_GLOSSARY_CONTEXT },
      tester: { plugins: [contentPlugin] },
    });

    expect(issues[0]?.rewrite).toEqual({ before: 'Reserve a visit today.', after: 'Book a visit today.' });
  });

  it('never offers a rewrite for locked text', async () => {
    const issues = await runRuleCase({
      rule: casing,
      testCase: {
        html: fixturePage('Home', '<button data-legal>Accept All Terms</button>'),
        context: { ...SENTENCE_CASE_CONTEXT, locked: [{ selector: '[data-legal]' }] },
      },
      tester: { plugins: [contentPlugin] },
    });

    expect(issues).toHaveLength(1);
    expect(issues[0]?.rewrite).toBeUndefined();
  });
});
