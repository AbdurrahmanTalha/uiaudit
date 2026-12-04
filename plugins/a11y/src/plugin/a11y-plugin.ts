import { API_VERSION, definePlugin } from '@uiaudit/core';
import { A11Y_PLUGIN_NAME, A11Y_PREFIX, ACCESSIBILITY_CATEGORY, RECOMMENDED_PRESET } from '../constants/index.js';
import { axeTargetsExtractor } from '../extractors/index.js';
import { axeCatchAll, buttonName, colorContrast, fieldLabel, imageAlt, linkName, targetSize } from '../rules/index.js';

export const a11yPlugin = definePlugin({
  name: A11Y_PLUGIN_NAME,
  apiVersion: API_VERSION,
  prefixes: [A11Y_PREFIX],
  categories: [ACCESSIBILITY_CATEGORY],
  rules: [colorContrast, buttonName, linkName, imageAlt, fieldLabel, targetSize, axeCatchAll],
  extractors: [axeTargetsExtractor],
  presets: { recommended: RECOMMENDED_PRESET },
});
