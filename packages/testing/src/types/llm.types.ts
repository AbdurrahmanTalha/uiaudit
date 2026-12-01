import type { ILlmService, ILlmStructuredOptions } from '@uiaudit/core';

export type TMockLlmCallKind = 'structured' | 'complete';

export interface IMockLlmRecordings {
  ordered?: unknown[];
  byCacheKey?: Record<string, unknown>;
  provider?: string;
  model?: string;
}

export type TMockLlmResponses = unknown[] | IMockLlmRecordings;

export interface IMockLlmCall {
  kind: TMockLlmCallKind;
  prompt: string;
  cacheKey?: string;
  options?: ILlmStructuredOptions;
  response: unknown;
}

export interface IMockLlmService extends ILlmService {
  calls: IMockLlmCall[];
  remaining(): number;
}
