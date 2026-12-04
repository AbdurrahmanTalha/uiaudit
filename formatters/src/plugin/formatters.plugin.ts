import { API_VERSION, definePlugin } from '@uiaudit/core';
import { FORMATTERS_PLUGIN_NAME, FORMATTERS_PLUGIN_PREFIXES } from '../constants/index.js';
import { csv, github, html, json, junit, markdown, sarif, stylish } from '../formatters/index.js';

export const formattersPlugin = definePlugin({
  name: FORMATTERS_PLUGIN_NAME,
  apiVersion: API_VERSION,
  prefixes: FORMATTERS_PLUGIN_PREFIXES,
  formatters: [stylish, json, sarif, markdown, html, csv, github, junit],
});
