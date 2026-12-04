import { DEFAULT_OLLAMA_MODEL, OLLAMA_API_URL, OLLAMA_CHAT_PATH } from '../constants/index.js';
import type { IHttpProviderOptions, IImagePart, ILlmProvider, ILlmRequest, ITextPart } from '../types/index.js';
import { ollamaResponseSchema } from '../validators/index.js';
import { joinText, postJson, resolveFetch } from './http.js';

const textParts = (request: ILlmRequest): ITextPart[] => request.user.filter((part): part is ITextPart => part.kind === 'text');
const imageParts = (request: ILlmRequest): IImagePart[] => request.user.filter((part): part is IImagePart => part.kind === 'image');

export const ollamaRequestBody = (model: string, request: ILlmRequest): Record<string, unknown> => ({
  model,
  stream: false,
  options: { temperature: request.temperature, num_predict: request.maxTokens },
  messages: [
    { role: 'system', content: joinText(request.system) },
    { role: 'user', content: joinText(textParts(request)), images: imageParts(request).map((part) => part.base64) },
  ],
  ...(request.jsonSchema ? { format: request.jsonSchema } : {}),
});

export const createOllamaProvider = (options: IHttpProviderOptions = {}): ILlmProvider => {
  const model = options.model ?? DEFAULT_OLLAMA_MODEL;
  const fetcher = resolveFetch(options.fetch);
  return {
    name: 'ollama',
    model,
    async send(request) {
      const url = `${options.baseUrl ?? OLLAMA_API_URL}${OLLAMA_CHAT_PATH}`;
      const raw = await postJson(fetcher, url, {}, ollamaRequestBody(model, request));
      return { text: ollamaResponseSchema.parse(raw).message.content, raw };
    },
  };
};
