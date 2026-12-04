import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { contentReviewKeys, contentReviewSchema, createLlmService, createRecordedProvider } from '@uiaudit/plugin-ai';
import type { ILlmProvider, ILlmRequest } from '@uiaudit/plugin-ai';
import { FIXTURE_PAGE_ID, fixtureContext, fixtureSession, recordingPath } from './fixtures/index.js';

const countingProvider = (inner: ILlmProvider) => {
  const requests: ILlmRequest[] = [];
  const provider: ILlmProvider = {
    name: inner.name,
    model: inner.model,
    send: (request) => {
      requests.push(request);
      return inner.send(request);
    },
  };
  return { provider, requests };
};

const recorded = (name: string): ILlmProvider => createRecordedProvider({ recordings: recordingPath(name), model: 'fixture-model' });

const reviewOptions = (prompt: string) => ({ prompt, pages: [FIXTURE_PAGE_ID], agreementKeys: contentReviewKeys });

describe('createLlmService grounding', () => {
  it('drops items that cite unit or node IDs missing from the session', async () => {
    const session = fixtureSession();
    const llm = createLlmService(recorded('grounding'), { session: () => session });
    const result = await llm.structured(contentReviewSchema, reviewOptions('GROUNDING-CASE'));
    expect(result.value.units.map((unit) => unit.unitId)).toEqual(['t-button']);
    expect(result.value.pageIssues).toHaveLength(1);
    expect(result.value.pageIssues[0]?.relatedUnitIds).toEqual(['t-price']);
    expect(result.droppedUngrounded).toBe(3);
    expect(result.agreement['unit:t-button:clear']).toBe(1);
  });

  it('binds a session through forSession', async () => {
    const llm = createLlmService(recorded('grounding')).forSession(fixtureSession());
    const result = await llm.structured(contentReviewSchema, reviewOptions('GROUNDING-CASE'));
    expect(result.droppedUngrounded).toBe(3);
  });
});

describe('createLlmService agreement', () => {
  it('keeps findings seen in at least 2 of 3 runs and sets confidence from the agreement', async () => {
    const llm = createLlmService(recorded('agreement')).forSession(fixtureSession());
    const result = await llm.structured(contentReviewSchema, reviewOptions('AGREEMENT-CASE'));
    expect(result.value.units).toHaveLength(1);
    expect(result.value.units[0]?.issues.map((issue) => issue.criterion)).toEqual(['clear']);
    expect(result.agreement['unit:t-button:clear']).toBeCloseTo(2 / 3);
    expect(result.agreement['unit:t-button:concise']).toBeCloseTo(1 / 3);
    expect(result.agreement['unit:t-title:useful']).toBeCloseTo(1 / 3);
    expect(llm.agreementThreshold).toBeCloseTo(2 / 3);
  });

  it('sends three runs at temperature 0 with a JSON schema', async () => {
    const { provider, requests } = countingProvider(recorded('agreement'));
    await createLlmService(provider).forSession(fixtureSession()).structured(contentReviewSchema, reviewOptions('AGREEMENT-CASE'));
    expect(requests.map((request) => request.run).sort()).toEqual([0, 1, 2]);
    expect(requests.every((request) => request.temperature === 0)).toBe(true);
    expect(requests[0]?.jsonSchema).toMatchObject({ type: 'object' });
  });

  it('fails when no run produces valid output', async () => {
    const broken: ILlmProvider = { name: 'broken', model: 'm', send: async () => ({ text: 'not json' }) };
    await expect(createLlmService(broken).structured(z.object({ a: z.string() }), { prompt: 'x' })).rejects.toThrow(/no valid output/);
  });
});

describe('createLlmService cache', () => {
  it('returns identical output from the disk cache on repeat without calling the provider', async () => {
    const cacheDir = mkdtempSync(join(tmpdir(), 'uiaudit-ai-cache-'));
    const { provider, requests } = countingProvider(recorded('agreement'));
    const session = fixtureSession();
    const first = await createLlmService(provider, { cacheDir }).forSession(session).structured(contentReviewSchema, reviewOptions('AGREEMENT-CASE'));
    const second = await createLlmService(provider, { cacheDir }).forSession(session).structured(contentReviewSchema, reviewOptions('AGREEMENT-CASE'));
    expect(first.cached).toBe(false);
    expect(second.cached).toBe(true);
    expect(second.value).toEqual(first.value);
    expect(second.agreement).toEqual(first.agreement);
    expect(requests).toHaveLength(3);
  });

  it('misses the cache when the context changes', async () => {
    const cacheDir = mkdtempSync(join(tmpdir(), 'uiaudit-ai-cache-'));
    const { provider, requests } = countingProvider(recorded('agreement'));
    const options = reviewOptions('AGREEMENT-CASE');
    await createLlmService(provider, { cacheDir }).forSession(fixtureSession()).structured(contentReviewSchema, options);
    const changed = fixtureSession(fixtureContext({ voice: { tone: 'playful', rules: [] } }));
    const result = await createLlmService(provider, { cacheDir }).forSession(changed).structured(contentReviewSchema, options);
    expect(result.cached).toBe(false);
    expect(requests).toHaveLength(6);
  });

  it('caches plain completions', async () => {
    const cacheDir = mkdtempSync(join(tmpdir(), 'uiaudit-ai-cache-'));
    let calls = 0;
    const provider: ILlmProvider = { name: 'p', model: 'm', send: async () => ({ text: `answer ${++calls}` }) };
    const llm = createLlmService(provider, { cacheDir });
    expect(await llm.complete('hello')).toBe('answer 1');
    expect(await llm.complete('hello')).toBe('answer 1');
    expect(calls).toBe(1);
  });
});

describe('layered prompt', () => {
  it('sends the global context as a cached prefix and attaches page nodes, text and screenshot', async () => {
    const cwd = mkdtempSync(join(tmpdir(), 'uiaudit-ai-prompt-'));
    writeFileSync(join(cwd, 'style.md'), 'Never say "Transmit".');
    writeFileSync(join(cwd, 'shot.png'), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const context = fixtureContext({ references: ['./style.md'] });
    const { provider, requests } = countingProvider(recorded('agreement'));
    const llm = createLlmService(provider, { cwd, runs: 1 }).forSession(fixtureSession(context, 'shot.png'));
    await llm.structured(contentReviewSchema, { ...reviewOptions('AGREEMENT-CASE'), excerpts: ['"Book" is used on 4 pages'] });
    const [request] = requests;
    const [instructions, global] = request?.system ?? [];
    expect(instructions?.cache).toBeUndefined();
    expect(global?.cache).toBe(true);
    expect(global?.text).toContain('Book; avoid: Reserve');
    expect(global?.text).toContain('Never say "Transmit".');
    const userText = request?.user.flatMap((part) => (part.kind === 'text' ? [part.text] : [])).join('\n') ?? '';
    expect(userText).toContain('Primary action: Book an appointment');
    expect(userText).toContain('n-button button[button] "Submit"');
    expect(userText).toContain('t-price body "Your appointment costs £45 on 6 June."');
    expect(userText).toContain('"Book" is used on 4 pages');
    expect(request?.user.some((part) => part.kind === 'image' && part.mediaType === 'image/png')).toBe(true);
  });
});
