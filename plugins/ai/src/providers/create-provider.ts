import { DEFAULT_UPSTREAM_PROVIDER } from '../constants/index';
import type { IHttpProviderOptions, ILlmProvider, IProviderSelection, TUpstreamProviderName } from '../types/index';
import { createAnthropicProvider } from './anthropic-provider';
import { createOllamaProvider } from './ollama-provider';
import { createOpenAiProvider } from './openai-provider';
import { createRecordedProvider } from './recorded-provider';

const upstreamFactories: Record<TUpstreamProviderName, (options: IHttpProviderOptions) => ILlmProvider> = {
  anthropic: createAnthropicProvider,
  openai: createOpenAiProvider,
  ollama: createOllamaProvider,
};

const httpOptions = (selection: IProviderSelection): IHttpProviderOptions => ({
  ...(selection.model ? { model: selection.model } : {}),
  ...(selection.apiKey ? { apiKey: selection.apiKey } : {}),
  ...(selection.baseUrl ? { baseUrl: selection.baseUrl } : {}),
  ...(selection.fetch ? { fetch: selection.fetch } : {}),
});

const recordedProvider = (selection: IProviderSelection): ILlmProvider => {
  if (!selection.recordings) throw new Error("The 'recorded' provider needs a recordings file path.");
  const upstream = upstreamFactories[selection.upstream ?? DEFAULT_UPSTREAM_PROVIDER](httpOptions(selection));
  return createRecordedProvider({
    recordings: selection.recordings,
    upstream,
    ...(selection.model ? { model: selection.model } : {}),
    ...(selection.record !== undefined ? { record: selection.record } : {}),
  });
};

export const createProvider = (selection: IProviderSelection): ILlmProvider =>
  selection.provider === 'recorded' ? recordedProvider(selection) : upstreamFactories[selection.provider](httpOptions(selection));
