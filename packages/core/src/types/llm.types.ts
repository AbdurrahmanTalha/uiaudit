import type { z } from 'zod';

export interface ILlmStructuredOptions<T = unknown> {
  prompt: string;
  pages?: string[];
  flow?: string;
  excerpts?: string[];
  runs?: number;
  agreementKeys?: (result: T) => string[];
  cacheKey?: string;
}

export interface ILlmStructuredResult<T> {
  value: T;
  agreement: Record<string, number>;
  cached: boolean;
  droppedUngrounded: number;
}

export interface ILlmService {
  provider: string;
  model: string;
  structured<S extends z.ZodTypeAny>(
    schema: S,
    opts: ILlmStructuredOptions<z.infer<S>>,
  ): Promise<ILlmStructuredResult<z.infer<S>>>;
  complete(prompt: string, opts?: { cacheKey?: string }): Promise<string>;
}
