import { afterAll, describe, expect, it } from 'vitest';
import { closeTestHarness, runRuleCase } from '@uiaudit/testing';
import contentPlugin, { casing, contentRules, glossary, recommended } from '@uiaudit/plugin-content';
import { BOOKING_GLOSSARY_CONTEXT, SENTENCE_CASE_CONTEXT, fixturePage } from './fixtures/index.js';

afterAll(() => closeTestHarness());

describe('content plugin', () => {
  it('exposes every rule, the analyzers and a complete recommended preset', () => {
    expect(contentPlugin.prefixes).toEqual(['content']);
    expect(contentPlugin.analyzers?.map((analyzer) => analyzer.id)).toEqual(['site-index', 'concepts', 'readability']);
    expect(Object.keys(recommended.rules).sort()).toEqual(contentRules.map((rule) => rule.meta.id).sort());
    expect(contentPlugin.presets?.recommended).toBe(recommended);
  });

  it('declares context for rules that need it', () => {
    const needingContext = contentRules.filter((rule) => rule.meta.requires?.includes('context')).map((rule) => rule.meta.id);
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
