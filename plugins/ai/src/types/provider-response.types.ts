import type { z } from 'zod';
import type {
  anthropicResponseSchema,
  ollamaResponseSchema,
  openAiResponseSchema,
} from '../validators/provider-response.validators.js';

export type TAnthropicResponse = z.infer<typeof anthropicResponseSchema>;
export type TOpenAiResponse = z.infer<typeof openAiResponseSchema>;
export type TOllamaResponse = z.infer<typeof ollamaResponseSchema>;
