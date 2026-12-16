export const CAPTURE_PLUGIN_NAME = '@uiaudit/capture';
export const CAPTURE_PLUGIN_PREFIX = 'capture';
export const CRAWL_SOURCE_ID = 'crawl';
export const SITEMAP_SOURCE_ID = 'sitemap';
export const DEFAULT_SOURCE_LIMIT = 50;
export const DEFAULT_CRAWL_DEPTH = 3;
export const HOME_PAGE_ID = 'home';
export const NON_PAGE_EXTENSIONS = [
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.svg',
  '.webp',
  '.ico',
  '.css',
  '.js',
  '.mjs',
  '.json',
  '.xml',
  '.pdf',
  '.zip',
  '.woff',
  '.woff2',
  '.ttf',
  '.mp4',
  '.mp3',
  '.txt',
];
export const ANCHOR_HREF_PATTERN = /<a\b[^>]*?\bhref\s*=\s*(["'])(.*?)\1/gi;
export const SITEMAP_LOC_PATTERN = /<loc>\s*([\s\S]*?)\s*<\/loc>/gi;
