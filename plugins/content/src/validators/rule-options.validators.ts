import { z } from 'zod';
import { expandLengthShorthand } from '../utils/length-shorthand.js';

export const textCaseSchema = z.enum(['sentence', 'title', 'upper']);

export const lengthLimitSchema = z.object({
  words: z.number().int().positive().optional(),
  sentences: z.number().int().positive().optional(),
});

export const lengthOptionsSchema = z.preprocess(
  expandLengthShorthand,
  z.object({
    limits: z.record(z.string(), lengthLimitSchema).default({}),
  }),
);

export const readabilityOptionsSchema = z.object({
  target: z.number().positive().optional(),
  tolerance: z.number().min(0).default(0),
  minWords: z.number().int().positive().default(12),
  page: z.boolean().default(true),
});

export const vagueLinkOptionsSchema = z.object({
  phrases: z.array(z.string()).default([]),
  checkDestinations: z.boolean().default(true),
});

export const labelDestinationOptionsSchema = z.object({
  ignoreWords: z.array(z.string()).default([]),
});

export const casingOptionsSchema = z.object({
  button: textCaseSchema.optional(),
  heading: textCaseSchema.optional(),
  properNouns: z.array(z.string()).default([]),
});

export const formatOptionsSchema = z.object({
  preferred: z
    .object({
      date: z.string().optional(),
      time: z.string().optional(),
      price: z.string().optional(),
      number: z.string().optional(),
    })
    .default({}),
});

export const inclusiveOptionsSchema = z.object({
  ignore: z.array(z.string()).default([]),
  binary: z.boolean().default(false),
});

export const undefinedAbbreviationOptionsSchema = z.object({
  allow: z.array(z.string()).default([]),
});

export const termVariantsOptionsSchema = z.object({
  minVariants: z.number().int().min(2).default(2),
});
