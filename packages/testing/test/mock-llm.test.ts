import { describe, expect, it } from 'vitest';
import { mockLlm, RuleTester } from '@uiaudit/testing';
import { headingSummarySchema, SUMMARY_CACHE_KEY, vagueHeading } from './fixtures/index.js';

describe('mockLlm', () => {
  it('replays ordered responses and validates them with the schema', async () => {
    const llm = mockLlm([{ verdict: 'clear', reason: 'names the task' }, { verdict: 'vague', reason: 'generic' }]);
    const first = await llm.structured(headingSummarySchema, { prompt: 'one' });
    const second = await llm.structured(headingSummarySchema, { prompt: 'two' });
    expect(first.value.verdict).toBe('clear');
    expect(second.value.verdict).toBe('vague');
    expect(llm.calls.map((call) => call.prompt)).toEqual(['one', 'two']);
    expect(llm.remaining()).toBe(0);
  });

  it('prefers responses recorded by cache key', async () => {
    const llm = mockLlm({ ordered: ['fallback'], byCacheKey: { [SUMMARY_CACHE_KEY]: { verdict: 'vague', reason: 'keyed' } } });
    const keyed = await llm.structured(headingSummarySchema, { prompt: 'p', cacheKey: SUMMARY_CACHE_KEY });
    expect(keyed.value.reason).toBe('keyed');
    expect(await llm.complete('c')).toBe('fallback');
  });

  it('computes agreement from agreement keys', async () => {
    const llm = mockLlm([{ verdict: 'clear', reason: 'ok' }]);
    const result = await llm.structured(headingSummarySchema, { prompt: 'p', agreementKeys: (value) => [value.verdict] });
    expect(result.agreement).toEqual({ clear: 1 });
  });

  it('throws when recordings run out or do not match the schema', async () => {
    await expect(mockLlm([]).complete('nothing')).rejects.toThrow(/no recorded response/);
    await expect(mockLlm([{ verdict: 'maybe' }]).structured(headingSummarySchema, { prompt: 'p' })).rejects.toThrow();
  });
});

new RuleTester().run(vagueHeading, {
  valid: [
    {
      name: 'clear heading',
      html: '<h1>Pay your invoice</h1>',
      llm: mockLlm({ byCacheKey: { 'summary:index': { verdict: 'clear', reason: 'names the task' } } }),
    },
    { name: 'skipped without an llm', html: '<h1>Welcome</h1>' },
  ],
  invalid: [
    {
      name: 'vague heading',
      html: '<h1>Welcome</h1>',
      llm: mockLlm([{ verdict: 'vague', reason: 'does not name the task' }]),
      issues: [{ messageIncludes: 'does not name the task', nodeCount: 1 }],
    },
  ],
});
