import { z } from 'zod';
import { DEFAULT_SARIF_FILE, FALSE_INPUT, INPUT_LIST_SEPARATOR, TRUE_INPUT } from '../constants/index.js';

const optionalText = z.string().optional().transform((value) => (value && value.length > 0 ? value : undefined));

const booleanInput = (fallback: boolean) =>
  z
    .string()
    .optional()
    .transform((value) => (value === undefined || value === '' ? fallback : value.toLowerCase() === TRUE_INPUT));

export const triStateInputSchema = z
  .string()
  .optional()
  .transform((value) => (value === TRUE_INPUT ? true : value === FALSE_INPUT ? false : undefined));

export const actionInputsSchema = z.object({
  targets: z
    .string()
    .optional()
    .transform((value) => (value ?? '').split(INPUT_LIST_SEPARATOR).filter((item) => item.length > 0)),
  config: optionalText,
  workingDirectory: optionalText,
  sarifFile: optionalText.transform((value) => value ?? DEFAULT_SARIF_FILE),
  maxWarnings: optionalText.pipe(z.coerce.number().int().min(0).optional()),
  baseline: optionalText,
  ai: triStateInputSchema,
  failOnIssues: booleanInput(true),
  comment: booleanInput(false),
  githubToken: optionalText,
});

export const pullRequestEventSchema = z.object({
  pull_request: z.object({ number: z.number() }).optional(),
  number: z.number().optional(),
});
