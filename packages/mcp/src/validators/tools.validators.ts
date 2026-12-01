import { z } from 'zod';
import { PROFILE_NAME_PATTERN } from '../constants/index.js';

export const lintToolInputSchema = z.object({
  targets: z.array(z.string()).optional().describe('HTML files, folders, globs or http(s) URLs. Leave empty to lint what the config lists.'),
  html: z.string().optional().describe('An inline HTML document to lint instead of targets.'),
  name: z.string().optional().describe('Page id to use for the inline HTML.'),
  rules: z.array(z.string()).optional().describe('Run only these rule ids.'),
  viewports: z.array(z.string()).optional().describe('Viewports such as mobile, tablet, desktop.'),
  profile: z.string().regex(PROFILE_NAME_PATTERN).optional().describe('Name of a configured auth profile to capture with.'),
  ai: z.boolean().optional().describe('Run AI rules when the AI plugin is configured.'),
});

export const explainRuleInputSchema = z.object({
  rule: z.string().describe('Rule id, e.g. content/term-variants.'),
});

export const listRulesInputSchema = z.object({
  plugin: z.string().optional().describe('Only rules from this plugin.'),
  enabledOnly: z.boolean().optional().describe('Only rules that are enabled.'),
});
