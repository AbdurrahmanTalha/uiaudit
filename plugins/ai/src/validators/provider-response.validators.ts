import { z } from 'zod';

export const anthropicContentBlockSchema = z.object({
  type: z.string(),
  text: z.string().optional(),
});

export const anthropicResponseSchema = z.object({
  content: z.array(anthropicContentBlockSchema),
  stop_reason: z.string().nullable().optional(),
});

export const openAiResponseSchema = z.object({
  choices: z.array(
    z.object({
      message: z.object({ content: z.string().nullable() }),
    }),
  ).min(1),
});

export const ollamaResponseSchema = z.object({
  message: z.object({ content: z.string() }),
});
