import { API_VERSION, definePlugin } from '@uiaudit/core';
import { CAPTURE_PLUGIN_NAME, CAPTURE_PLUGIN_PREFIX } from '../constants/index.js';
import { crawlSource } from './crawl-source.js';
import { sitemapSource } from './sitemap-source.js';

export const capturePlugin = definePlugin({
  name: CAPTURE_PLUGIN_NAME,
  apiVersion: API_VERSION,
  prefixes: [CAPTURE_PLUGIN_PREFIX],
  sources: [crawlSource, sitemapSource],
});
