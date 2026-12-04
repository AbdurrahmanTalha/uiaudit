import {
  ANTHROPIC_API_KEY_ENV,
  ANTHROPIC_API_URL,
  ANTHROPIC_API_VERSION,
  ANTHROPIC_REFUSAL_STOP_REASON,
  DEFAULT_ANTHROPIC_MODEL,
} from '../constants/index.js';
import type { IHttpProviderOptions, ILlmProvider, ILlmRequest, ITextPart, TAnthropicResponse, TPromptPart } from '../types/index.js';
import { anthropicResponseSchema } from '../validators/index.js';
import { postJson, requireApiKey, resolveFetch } from './http.js';

const cacheControl = (part: ITextPart) => (part.cache ? { cache_control: { type: 'ephemeral' } } : {});

const systemBlocks = (parts: ITextPart[]) => parts.map((part) => ({ type: 'text', text: part.text, ...cacheControl(part) }));

const userBlock = (part: TPromptPart) =>
  part.kind === 'text'
    ? { type: 'text', text: part.text, ...cacheControl(part) }
    : { type: 'image', source: { type: 'base64', media_type: part.mediaType, data: part.base64 } };

const outputConfig = (request: ILlmRequest) =>
  request.jsonSchema ? { output_config: { format: { type: 'json_schema', schema: request.jsonSchema } } } : {};

export const anthropicRequestBody = (model: string, request: ILlmRequest): Record<string, unknown> => ({
  model,
  max_tokens: request.maxTokens,
  system: systemBlocks(request.system),
  messages: [{ role: 'user', content: request.user.map(userBlock) }],
  ...outputConfig(request),
});

const responseText = (response: TAnthropicResponse): string => {
  if (response.stop_reason === ANTHROPIC_REFUSAL_STOP_REASON) throw new Error('The Anthropic model declined this request.');
  return response.content.filter((block) => block.type === 'text').map((block) => block.text ?? '').join('');
};

export const createAnthropicProvider = (options: IHttpProviderOptions = {}): ILlmProvider => {
  const model = options.model ?? DEFAULT_ANTHROPIC_MODEL;
  const fetcher = resolveFetch(options.fetch);
  return {
    name: 'anthropic',
    model,
    async send(request) {
      const headers = {
        'x-api-key': requireApiKey(options.apiKey, ANTHROPIC_API_KEY_ENV, 'anthropic'),
        'anthropic-version': ANTHROPIC_API_VERSION,
      };
      const raw = await postJson(fetcher, options.baseUrl ?? ANTHROPIC_API_URL, headers, anthropicRequestBody(model, request));
      return { text: responseText(anthropicResponseSchema.parse(raw)), raw };
    },
  };
};
