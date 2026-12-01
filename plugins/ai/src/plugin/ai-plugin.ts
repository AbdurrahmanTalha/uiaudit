import { API_VERSION, definePlugin } from '@uiaudit/core';
import type { IPluginDefinition, IPreset } from '@uiaudit/core';
import { AI_CATEGORY_COMMUNICATIONAL, AI_CATEGORY_CONCEPTUAL, AI_CATEGORY_CONTENT, AI_PLUGIN_NAME, AI_RULE_PREFIX } from '../constants/index.js';
import { createProvider } from '../providers/index.js';
import { conceptReview, contentReview, flowWalkthrough, heuristics } from '../rules/index.js';
import { createLlmService } from '../service/index.js';
import type { IAiLlmService, IAiPluginOptions, IProviderSelection, TAiPluginSettings } from '../types/index.js';
import { aiPluginOptionsSchema } from '../validators/index.js';

export const AI_RULES = [contentReview, flowWalkthrough, conceptReview, heuristics];

const recommendedPreset: IPreset = {
  rules: Object.fromEntries(AI_RULES.map((rule) => [rule.meta.id, 'warn'])),
};

const providerSelection = (settings: TAiPluginSettings, options: IAiPluginOptions): IProviderSelection => ({
  provider: settings.provider,
  ...(settings.model ? { model: settings.model } : {}),
  ...(settings.apiKey ? { apiKey: settings.apiKey } : {}),
  ...(settings.baseUrl ? { baseUrl: settings.baseUrl } : {}),
  ...(settings.recordings ? { recordings: settings.recordings } : {}),
  ...(settings.record !== undefined ? { record: settings.record } : {}),
  ...(settings.upstream ? { upstream: settings.upstream } : {}),
  ...(options.fetch ? { fetch: options.fetch } : {}),
});

export const createAiLlm = (options: IAiPluginOptions = {}): IAiLlmService => {
  const settings = aiPluginOptionsSchema.parse(options);
  return createLlmService(createProvider(providerSelection(settings, options)), {
    ...(options.context !== undefined ? { context: options.context } : {}),
    ...(settings.cacheDir !== undefined ? { cacheDir: settings.cacheDir } : {}),
    ...(settings.cwd ? { cwd: settings.cwd } : {}),
    ...(settings.runs ? { runs: settings.runs } : {}),
    ...(settings.maxTokens ? { maxTokens: settings.maxTokens } : {}),
  });
};

export const ai = (options: IAiPluginOptions = {}): IPluginDefinition =>
  definePlugin({
    name: AI_PLUGIN_NAME,
    apiVersion: API_VERSION,
    prefixes: [AI_RULE_PREFIX],
    rules: AI_RULES,
    presets: { recommended: recommendedPreset },
    llm: createAiLlm(options),
    categories: [AI_CATEGORY_CONTENT, AI_CATEGORY_CONCEPTUAL, AI_CATEGORY_COMMUNICATIONAL],
  });
