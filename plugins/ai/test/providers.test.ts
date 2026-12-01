import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  createAnthropicProvider,
  createOllamaProvider,
  createOpenAiProvider,
  createProvider,
  createRecordedProvider,
  DEFAULT_ANTHROPIC_MODEL,
  recordingKey,
} from '@uiaudit/plugin-ai';
import type { ILlmProvider, ILlmRequest, TFetch } from '@uiaudit/plugin-ai';

const request: ILlmRequest = {
  system: [{ kind: 'text', text: 'rules' }, { kind: 'text', text: 'context', cache: true }],
  user: [{ kind: 'text', text: 'page' }, { kind: 'image', mediaType: 'image/png', base64: 'AAAA' }],
  temperature: 0,
  maxTokens: 1000,
  run: 0,
  jsonSchema: { type: 'object' },
};

const stubFetch = (reply: unknown, status = 200) => {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetcher = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(reply), { status });
  }) as unknown as TFetch;
  const body = (index = 0) => JSON.parse(String(calls[index]?.init.body)) as Record<string, any>;
  return { fetcher, calls, body };
};

describe('anthropic provider', () => {
  it('caches the global context, sends images as base64 and constrains output to the schema', async () => {
    const stub = stubFetch({ content: [{ type: 'text', text: '{"ok":true}' }], stop_reason: 'end_turn' });
    const provider = createAnthropicProvider({ apiKey: 'k', fetch: stub.fetcher });
    expect(provider.model).toBe(DEFAULT_ANTHROPIC_MODEL);
    expect((await provider.send(request)).text).toBe('{"ok":true}');
    const body = stub.body();
    expect(stub.calls[0]?.url).toBe('https://api.anthropic.com/v1/messages');
    expect((stub.calls[0]?.init.headers as Record<string, string>)['x-api-key']).toBe('k');
    expect(body.system[1]).toEqual({ type: 'text', text: 'context', cache_control: { type: 'ephemeral' } });
    expect(body.system[0].cache_control).toBeUndefined();
    expect(body.messages[0].content[1]).toEqual({ type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'AAAA' } });
    expect(body.output_config).toEqual({ format: { type: 'json_schema', schema: { type: 'object' } } });
  });

  it('reports refusals and HTTP errors', async () => {
    const refused = stubFetch({ content: [], stop_reason: 'refusal' });
    await expect(createAnthropicProvider({ apiKey: 'k', fetch: refused.fetcher }).send(request)).rejects.toThrow(/declined/);
    const failing = stubFetch({ error: 'nope' }, 500);
    await expect(createAnthropicProvider({ apiKey: 'k', fetch: failing.fetcher }).send(request)).rejects.toThrow(/500/);
  });

  it('needs an API key only when sending', async () => {
    const saved = process.env.ANTHROPIC_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    const provider = createAnthropicProvider({ fetch: stubFetch({}).fetcher });
    await expect(provider.send(request)).rejects.toThrow(/ANTHROPIC_API_KEY/);
    if (saved !== undefined) process.env.ANTHROPIC_API_KEY = saved;
  });
});

describe('openai and ollama providers', () => {
  it('builds a chat completion with a json_schema response format', async () => {
    const stub = stubFetch({ choices: [{ message: { content: '{"a":1}' } }] });
    const text = (await createOpenAiProvider({ apiKey: 'k', fetch: stub.fetcher }).send(request)).text;
    expect(text).toBe('{"a":1}');
    const body = stub.body();
    expect(stub.calls[0]?.url).toBe('https://api.openai.com/v1/chat/completions');
    expect(body.temperature).toBe(0);
    expect(body.response_format.type).toBe('json_schema');
    expect(body.messages[1].content[1].image_url.url).toBe('data:image/png;base64,AAAA');
  });

  it('calls a local ollama server with the schema as format', async () => {
    const stub = stubFetch({ message: { content: '{"b":2}' } });
    expect((await createOllamaProvider({ fetch: stub.fetcher }).send(request)).text).toBe('{"b":2}');
    const body = stub.body();
    expect(stub.calls[0]?.url).toBe('http://localhost:11434/api/chat');
    expect(body.format).toEqual({ type: 'object' });
    expect(body.messages[1].images).toEqual(['AAAA']);
    expect(body.stream).toBe(false);
  });
});

describe('recorded provider', () => {
  it('records upstream responses when recording and replays them later', async () => {
    const recordings = join(mkdtempSync(join(tmpdir(), 'uiaudit-ai-rec-')), 'session.json');
    let upstreamCalls = 0;
    const upstream: ILlmProvider = { name: 'up', model: 'up-model', send: async () => ({ text: `reply ${++upstreamCalls}`, raw: { id: 1 } }) };
    const recorder = createRecordedProvider({ recordings, upstream, record: true });
    expect((await recorder.send(request)).text).toBe('reply 1');
    const saved = JSON.parse(readFileSync(recordings, 'utf8'));
    expect(saved.entries[0]).toMatchObject({ key: recordingKey(request), run: 0, response: 'reply 1' });
    const replayer = createRecordedProvider({ recordings, record: false });
    expect((await replayer.send(request)).text).toBe('reply 1');
    expect(upstreamCalls).toBe(1);
  });

  it('fails clearly when nothing matches', async () => {
    const recordings = join(mkdtempSync(join(tmpdir(), 'uiaudit-ai-rec-')), 'empty.json');
    await expect(createRecordedProvider({ recordings, record: false }).send(request)).rejects.toThrow(/No recorded LLM response/);
  });

  it('is selected by createProvider and needs a recordings path', () => {
    expect(createProvider({ provider: 'recorded', recordings: '/tmp/x.json' }).name).toBe('recorded');
    expect(() => createProvider({ provider: 'recorded' })).toThrow(/recordings/);
    expect(createProvider({ provider: 'openai' }).name).toBe('openai');
  });
});
