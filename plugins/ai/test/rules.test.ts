import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { lint } from '@uiaudit/core';
import { closeTestHarness, renderSnapshot, RuleTester } from '@uiaudit/testing';
import ai, { conceptReview, contentReview, createAiLlm, flowWalkthrough, heuristics } from '@uiaudit/plugin-ai';
import {
  BOOKING_HTML,
  FLOW_DEFINITION,
  FLOW_DETAILS_HTML,
  FLOW_HOME_HTML,
  FLOW_PAYMENT_HTML,
  INVOICE_HTML,
  RULE_CONTEXT,
  writeRuleRecordings,
} from './fixtures/index.js';

const recordings = join(mkdtempSync(join(tmpdir(), 'uiaudit-ai-rules-')), 'rules.json');
const llm = createAiLlm({ provider: 'recorded', recordings, record: false });

beforeAll(async () => {
  writeRuleRecordings(recordings, await renderSnapshot(BOOKING_HTML));
});

afterAll(closeTestHarness);

const tester = new RuleTester({ context: RULE_CONTEXT });

tester.run(contentReview, {
  valid: [{ name: 'clear invoice page', html: INVOICE_HTML, llm }],
  invalid: [
    {
      name: 'vague button and buried price',
      html: BOOKING_HTML,
      llm,
      issues: [
        { messageIncludes: 'concise: The price is buried', nodeCount: 1, severity: 'warning' },
        { messageIncludes: 'clear: "Submit" does not say', nodeCount: 1, severity: 'warning' },
      ],
    },
  ],
});

tester.run(heuristics, {
  valid: [{ name: 'clear invoice page', html: INVOICE_HTML, llm }],
  invalid: [
    {
      name: 'generic submit label',
      html: BOOKING_HTML,
      llm,
      issues: [{ messageIncludes: 'Match between system and the real world', nodeCount: 1 }],
    },
  ],
});

tester.run(conceptReview, {
  valid: [{ name: 'clear invoice page', html: INVOICE_HTML, llm }],
  invalid: [
    { name: 'form jargon', html: BOOKING_HTML, llm, issues: [{ messageIncludes: 'Term "Submit"' }] },
    {
      name: 'with user stories',
      html: BOOKING_HTML,
      llm,
      options: { userStories: true },
      issues: [{ messageIncludes: 'Term "Submit"' }, { messageIncludes: 'User stories', severity: 'info' }],
    },
  ],
});

tester.run(flowWalkthrough, {
  valid: [
    {
      name: 'label matches destination',
      pages: { home: FLOW_HOME_HTML, details: FLOW_PAYMENT_HTML },
      flows: [FLOW_DEFINITION],
      llm,
    },
  ],
  invalid: [
    {
      name: 'label does not match destination',
      pages: { home: FLOW_HOME_HTML, details: FLOW_DETAILS_HTML },
      flows: [FLOW_DEFINITION],
      llm,
      issues: [{ messageIncludes: 'Step 2 (details)', flow: 'Pay for a booking', pageId: 'details' }],
    },
  ],
});

describe('ai plugin through lint', () => {
  it('marks issues as AI, keeps a guarded rewrite and discards one that drops a price', async () => {
    const plugin = ai({ provider: 'recorded', recordings, record: false });
    const snapshot = await renderSnapshot(BOOKING_HTML);
    const { result } = await lint({
      cwd: process.cwd(),
      config: { plugins: [plugin], rules: { 'ai/content-review': 'warn' } },
      snapshots: { pages: [snapshot] },
      baselinePath: false,
    });
    const issues = result.issues.filter((issue) => issue.ruleId === 'ai/content-review');
    const button = issues.find((issue) => issue.message.startsWith('clear'));
    const price = issues.find((issue) => issue.message.startsWith('concise'));
    expect(issues).toHaveLength(2);
    expect(issues.every((issue) => issue.source === 'ai' && issue.confidence === 1)).toBe(true);
    expect(button?.rewrite).toEqual({ before: 'Submit', after: 'Book now' });
    expect(price?.rewrite).toBeUndefined();
    expect(price?.data?.rewriteRejected).toContain('missing-fact');
    expect(price?.data?.missingFacts).toContain('£45');
  });

  it('exposes the plugin contract', () => {
    const plugin = ai({ provider: 'recorded', recordings });
    expect(plugin.name).toBe('ai');
    expect(plugin.prefixes).toEqual(['ai']);
    expect(plugin.llm?.provider).toBe('recorded');
    expect(plugin.rules?.every((rule) => rule.meta.ai === true)).toBe(true);
    expect(Object.keys(plugin.presets?.recommended?.rules ?? {})).toEqual([
      'ai/content-review',
      'ai/flow-walkthrough',
      'ai/concept-review',
      'ai/heuristics',
    ]);
  });
});
