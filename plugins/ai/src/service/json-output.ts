import type { z } from 'zod';
import { zodToJsonSchema } from 'zod-to-json-schema';
import { JSON_FENCE_PATTERN } from '../constants/index.js';

const jsonCandidate = (text: string): string => {
  const fenced = JSON_FENCE_PATTERN.exec(text)?.[1];
  const body = fenced ?? text;
  const start = body.indexOf('{');
  const end = body.lastIndexOf('}');
  return start >= 0 && end > start ? body.slice(start, end + 1) : body.trim();
};

export const parseJsonText = (text: string): unknown => {
  try {
    return JSON.parse(jsonCandidate(text)) as unknown;
  } catch {
    return undefined;
  }
};

export const toJsonSchema = (schema: z.ZodTypeAny): Record<string, unknown> => {
  const { $schema: _ignored, ...rest } = zodToJsonSchema(schema, { $refStrategy: 'none' }) as Record<string, unknown>;
  return rest;
};

export const stableStringify = (value: unknown): string => {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([a], [b]) => a.localeCompare(b));
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
};
