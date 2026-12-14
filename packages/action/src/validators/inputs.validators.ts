import { z } from 'zod';
import { DEFAULT_SARIF_FILE, INPUT_LIST_SEPARATOR, TRUE_INPUT } from '../constants/index';

const optionalText = z
  .string()
  .optional()
  .transform((value) => (value && value.length > 0 ? value : undefined));

const booleanInput = (fallback: boolean) =>
  z
    .string()
    .optional()
    .transform((value) => (value === undefined || value === '' ? fallback : value.toLowerCase() === TRUE_INPUT));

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
  failOnIssues: booleanInput(true),
  comment: booleanInput(false),
  githubToken: optionalText,
});

export const pullRequestEventSchema = z.object({
  pull_request: z.object({ number: z.number() }).optional(),
  number: z.number().optional(),
});
