import type { z } from 'zod';
import type { crawlOptionsSchema, sitemapOptionsSchema } from '../validators/source.validators.js';

export type TCrawlOptions = z.infer<typeof crawlOptionsSchema>;
export type TCrawlOptionsInput = z.input<typeof crawlOptionsSchema>;
export type TSitemapOptions = z.infer<typeof sitemapOptionsSchema>;
export type TSitemapOptionsInput = z.input<typeof sitemapOptionsSchema>;
