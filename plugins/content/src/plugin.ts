import { API_VERSION, definePlugin } from '@uiaudit/core';
import { conceptsAnalyzer, readabilityAnalyzer, siteIndexAnalyzer } from './analyzers/index.js';
import { CONTENT_CATEGORY, CONTENT_PLUGIN_NAME, CONTENT_PREFIX } from './constants/index.js';
import { recommended } from './presets/index.js';
import { contentRules } from './rules/index.js';

export const contentPlugin = definePlugin({
  name: CONTENT_PLUGIN_NAME,
  apiVersion: API_VERSION,
  prefixes: [CONTENT_PREFIX],
  categories: [CONTENT_CATEGORY],
  rules: contentRules,
  analyzers: [siteIndexAnalyzer, conceptsAnalyzer, readabilityAnalyzer],
  presets: { recommended },
});
