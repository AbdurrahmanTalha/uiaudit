import { DEFAULT_OPENAI_MODEL, OPENAI_API_KEY_ENV, OPENAI_API_URL, OPENAI_CHAT_PATH, OPENAI_SCHEMA_NAME } from '../constants/index.js';
import type { IHttpProviderOptions, ILlmProvider, ILlmRequest, TPromptPart } from '../types/index.js';
import { openAiResponseSchema } from '../validators/index.js';
import { joinText, postJson, requireApiKey, resolveFetch } from './http.js';

const userPart = (part: TPromptPart) =>
  part.kind === 'text'
    ? { type: 'text', text: part.text }
    : { type: 'image_url', image_url: { url: `data:${part.mediaType};base64,${part.base64}` } };

const responseFormat = (request: ILlmRequest) =>
  request.jsonSchema
    ? { response_format: { type: 'json_schema', json_schema: { name: OPENAI_SCHEMA_NAME, schema: request.jsonSchema, strict: false } } }
    : {};

export const openAiRequestBody = (model: string, request: ILlmRequest): Record<string, unknown> => ({
  model,
  temperature: request.temperature,
  max_completion_tokens: request.maxTokens,
  messages: [
    { role: 'system', content: joinText(request.system) },
    { role: 'user', content: request.user.map(userPart) },
  ],
  ...responseFormat(request),
});

export const createOpenAiProvider = (options: IHttpProviderOptions = {}): ILlmProvider => {
  const model = options.model ?? DEFAULT_OPENAI_MODEL;
  const fetcher = resolveFetch(options.fetch);
  return {
    name: 'openai',
    model,
    async send(request) {
      const headers = { authorization: `Bearer ${requireApiKey(options.apiKey, OPENAI_API_KEY_ENV, 'openai')}` };
      const url = `${options.baseUrl ?? OPENAI_API_URL}${OPENAI_CHAT_PATH}`;
      const raw = await postJson(fetcher, url, headers, openAiRequestBody(model, request));
      const parsed = openAiResponseSchema.parse(raw);
      return { text: parsed.choices[0]?.message.content ?? '', raw };
    },
  };
};
