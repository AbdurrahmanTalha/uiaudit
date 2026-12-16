import { definePlugin } from '@uiaudit/core';
import { componentClustersAnalyzer, tokensAnalyzer } from './analyzers/index';
import { PLUGIN_API_VERSION, PLUGIN_NAME, PLUGIN_PREFIXES, RECOMMENDED_PRESET } from './constants/index';
import { stylesExtractor } from './extractors/index';
import {
  colorNearDuplicate,
  componentDrift,
  nearAlignment,
  siblingSpacing,
  spacingOffScale,
  typeScaleSprawl,
} from './rules/index';

export const visualPlugin = definePlugin({
  name: PLUGIN_NAME,
  apiVersion: PLUGIN_API_VERSION,
  prefixes: PLUGIN_PREFIXES,
  rules: [colorNearDuplicate, spacingOffScale, typeScaleSprawl, componentDrift, nearAlignment, siblingSpacing],
  analyzers: [tokensAnalyzer, componentClustersAnalyzer],
  extractors: [stylesExtractor],
  presets: { recommended: RECOMMENDED_PRESET },
});
