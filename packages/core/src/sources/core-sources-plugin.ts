import { API_VERSION, CORE_PLUGIN_NAME, CORE_PREFIX } from '../constants/index.js';
import { definePlugin } from '../define/index.js';
import { CORE_RULES } from '../rules/index.js';
import { filesSource } from './files-source.js';
import { flowsSource } from './flows-source.js';
import { urlsSource } from './urls-source.js';

export const coreSourcesPlugin = definePlugin({
  name: CORE_PLUGIN_NAME,
  apiVersion: API_VERSION,
  prefixes: [CORE_PREFIX],
  rules: CORE_RULES,
  sources: [urlsSource, filesSource, flowsSource],
  categories: ['core'],
});
