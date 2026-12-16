import { z } from 'zod';
import { FORMAT_IDS, LIST_SEPARATOR, RULE_SCOPES } from '../constants/index';

export const formatIdSchema = z.enum(FORMAT_IDS);

export const maxWarningsSchema = z.coerce.number().int().min(0);

export const listArgSchema = z.string().transform((value) =>
  value
    .split(LIST_SEPARATOR)
    .map((item) => item.trim())
    .filter((item) => item.length > 0),
);

export const ruleScopeSchema = z.enum(RULE_SCOPES as [string, ...string[]]);

export const ruleIdSchema = z
  .string()
  .regex(/^[a-z][a-z0-9-]*\/[a-z][a-z0-9-]*$/, 'Rule ids look like prefix/rule-name (lower-case, dashes).');

export const pluginNameSchema = z
  .string()
  .regex(/^[a-z][a-z0-9-]*$/, 'Plugin names are lower-case letters, digits and dashes.');

export const profileNameSchema = z
  .string()
  .regex(/^[\w.-]+$/, 'Profile names are letters, digits, dots, dashes and underscores.');
