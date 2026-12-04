import { createHash } from 'node:crypto';

export const hashText = (input: string, length = 16): string =>
  createHash('sha1').update(input).digest('hex').slice(0, length);
