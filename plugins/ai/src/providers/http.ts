import { ERROR_BODY_PREVIEW_LENGTH } from '../constants/index.js';
import type { TFetch } from '../types/index.js';

export const resolveFetch = (custom: TFetch | undefined): TFetch => custom ?? globalThis.fetch;

export const postJson = async (fetcher: TFetch, url: string, headers: Record<string, string>, body: unknown): Promise<unknown> => {
  const response = await fetcher(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`LLM request to ${url} failed with ${response.status}: ${text.slice(0, ERROR_BODY_PREVIEW_LENGTH)}`);
  }
  return JSON.parse(text) as unknown;
};

export const requireApiKey = (explicit: string | undefined, envName: string, provider: string): string => {
  const key = explicit ?? process.env[envName];
  if (!key) throw new Error(`The ${provider} provider needs an API key. Set ${envName} or pass apiKey.`);
  return key;
};

export const joinText = (parts: { text: string }[]): string => parts.map((part) => part.text).join('\n\n');
