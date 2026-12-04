import type { z } from 'zod';
import type { ILlmStructuredOptions, ILlmStructuredResult } from '@uiaudit/core';
import { MOCK_LLM_MODEL, MOCK_LLM_PROVIDER } from '../constants/index.js';
import type { IMockLlmCall, IMockLlmRecordings, IMockLlmService, TMockLlmCallKind, TMockLlmResponses } from '../types/index.js';

const toRecordings = (responses: TMockLlmResponses): IMockLlmRecordings =>
  Array.isArray(responses) ? { ordered: responses } : responses;

const agreementFor = (value: unknown, options: ILlmStructuredOptions): Record<string, number> =>
  Object.fromEntries((options.agreementKeys?.(value) ?? []).map((key) => [key, 1]));

const asCompletionText = (value: unknown): string => (typeof value === 'string' ? value : JSON.stringify(value));

export const mockLlm = (responses: TMockLlmResponses): IMockLlmService => {
  const recordings = toRecordings(responses);
  const queue = [...(recordings.ordered ?? [])];
  const keyed = recordings.byCacheKey ?? {};
  const calls: IMockLlmCall[] = [];

  const nextResponse = (kind: TMockLlmCallKind, prompt: string, cacheKey: string | undefined): unknown => {
    if (cacheKey !== undefined && Object.hasOwn(keyed, cacheKey)) return keyed[cacheKey];
    if (queue.length === 0) {
      const keyHint = cacheKey === undefined ? '' : ` (cacheKey '${cacheKey}')`;
      throw new Error(`mockLlm has no recorded response left for ${kind} call${keyHint}: ${prompt.slice(0, 80)}`);
    }
    return queue.shift();
  };

  const record = (call: IMockLlmCall): void => {
    calls.push(call);
  };

  return {
    provider: recordings.provider ?? MOCK_LLM_PROVIDER,
    model: recordings.model ?? MOCK_LLM_MODEL,
    calls,
    remaining: () => queue.length,
    async structured<S extends z.ZodTypeAny>(schema: S, options: ILlmStructuredOptions): Promise<ILlmStructuredResult<z.infer<S>>> {
      const raw = nextResponse('structured', options.prompt, options.cacheKey);
      const value: z.infer<S> = schema.parse(raw);
      record({ kind: 'structured', prompt: options.prompt, cacheKey: options.cacheKey, options, response: value });
      return { value, agreement: agreementFor(value, options), cached: false, droppedUngrounded: 0 };
    },
    async complete(prompt: string, options?: { cacheKey?: string }): Promise<string> {
      const text = asCompletionText(nextResponse('complete', prompt, options?.cacheKey));
      record({ kind: 'complete', prompt, cacheKey: options?.cacheKey, response: text });
      return text;
    },
  };
};
