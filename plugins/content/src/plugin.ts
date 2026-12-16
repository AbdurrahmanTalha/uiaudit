import { API_VERSION, definePlugin } from '@uiaudit/core';
import { conceptsAnalyzer, readabilityAnalyzer, siteIndexAnalyzer } from './analyzers/index';
import { CONTENT_CATEGORY, CONTENT_PLUGIN_NAME, CONTENT_PREFIX, RECOMMENDED_PRESET } from './constants/index';
import {
  actionLabelDrift,
  casing,
  format,
  glossary,
  inclusive,
  labelDestination,
  length,
  missingInfo,
  placeholderLabel,
  readability,
  termVariants,
  undefinedAbbreviation,
  vagueLink,
} from './rules/index';

export const contentPlugin = definePlugin({
  name: CONTENT_PLUGIN_NAME,
  apiVersion: API_VERSION,
  prefixes: [CONTENT_PREFIX],
  categories: [CONTENT_CATEGORY],
  rules: [
    termVariants,
    glossary,
    undefinedAbbreviation,
    actionLabelDrift,
    readability,
    length,
    vagueLink,
    labelDestination,
    placeholderLabel,
    casing,
    format,
    missingInfo,
    inclusive,
  ],
  analyzers: [siteIndexAnalyzer, conceptsAnalyzer, readabilityAnalyzer],
  presets: { recommended: RECOMMENDED_PRESET },
});
