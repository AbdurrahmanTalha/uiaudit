import { z } from 'zod';
import { DEFAULT_CRAWL_DEPTH, DEFAULT_SOURCE_LIMIT } from '../constants/index.js';

export const crawlOptionsSchema = z.object({
  start: z.string().optional(),
  limit: z.number().int().positive().default(DEFAULT_SOURCE_LIMIT),
  depth: z.number().int().nonnegative().default(DEFAULT_CRAWL_DEPTH),
  profile: z.string().nullable().optional(),
});

export const sitemapOptionsSchema = z.object({
  url: z.string(),
  limit: z.number().int().positive().default(DEFAULT_SOURCE_LIMIT),
  profile: z.string().nullable().optional(),
});
