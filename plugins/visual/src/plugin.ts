import { definePlugin } from '@uiaudit/core';
import { componentClustersAnalyzer, tokensAnalyzer } from './analyzers/index.js';
import { PLUGIN_API_VERSION, PLUGIN_NAME, PLUGIN_PREFIXES } from './constants/index.js';
import { stylesExtractor } from './extractors/index.js';
import { recommended } from './presets/index.js';
import {
  colorNearDuplicate,
  componentDrift,
  nearAlignment,
  siblingSpacing,
  spacingOffScale,
  typeScaleSprawl,
} from './rules/index.js';

export const visualRules = [colorNearDuplicate, spacingOffScale, typeScaleSprawl, componentDrift, nearAlignment, siblingSpacing];

export const visualPlugin = definePlugin({
  name: PLUGIN_NAME,
  apiVersion: PLUGIN_API_VERSION,
  prefixes: PLUGIN_PREFIXES,
  rules: visualRules,
  analyzers: [tokensAnalyzer, componentClustersAnalyzer],
  extractors: [stylesExtractor],
  presets: { recommended },
});
