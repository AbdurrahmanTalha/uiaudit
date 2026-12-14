import { API_VERSION, CORE_PLUGIN_NAME, CORE_PREFIX } from '../constants/index';
import { definePlugin } from '../define/index';
import { authExpiredRule, ruleErrorRule, unusedSuppressionRule } from '../rules/index';
import { filesSource } from './files-source';
import { flowsSource } from './flows-source';
import { urlsSource } from './urls-source';

export const coreSourcesPlugin = definePlugin({
  name: CORE_PLUGIN_NAME,
  apiVersion: API_VERSION,
  prefixes: [CORE_PREFIX],
  rules: [unusedSuppressionRule, ruleErrorRule, authExpiredRule],
  sources: [urlsSource, filesSource, flowsSource],
  categories: ['core'],
});
