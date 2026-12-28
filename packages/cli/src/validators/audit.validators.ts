import { z } from 'zod';
import { PAGE_HASHES_SCHEMA_VERSION } from '../constants/index';

export const pageHashesFileSchema = z.object({
  schemaVersion: z.literal(PAGE_HASHES_SCHEMA_VERSION),
  pages: z.record(z.string()),
});

export const outdatedPageHashesFileSchema = z.object({ schemaVersion: z.literal(1) });
