import { API_VERSION, definePlugin } from '@uiaudit/core';
import { FORMATTERS_PLUGIN_NAME, FORMATTERS_PLUGIN_PREFIXES } from '../constants/index';
import { compact, github, html, json, markdown, stylish } from '../formatters/index';

export const formattersPlugin = definePlugin({
  name: FORMATTERS_PLUGIN_NAME,
  apiVersion: API_VERSION,
  prefixes: FORMATTERS_PLUGIN_PREFIXES,
  formatters: [stylish, compact, json, markdown, html, github],
});
