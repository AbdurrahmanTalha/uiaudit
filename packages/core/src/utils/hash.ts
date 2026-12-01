import { createHash } from 'node:crypto';

export const stableHash = (input: string): string =>
  createHash('sha1').update(input).digest('hex').slice(0, 16);

export const normalizeText = (text: string): string => text.toLowerCase().replace(/\s+/g, ' ').trim();
