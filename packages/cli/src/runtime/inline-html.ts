import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { INLINE_HTML_PREFIX } from '../constants/index.js';
import type { IInlineHtmlFile } from '../types/index.js';
import { toKebabCase } from '../utils/index.js';

export const writeInlineHtml = async (html: string, name: string): Promise<IInlineHtmlFile> => {
  const directory = await mkdtemp(join(tmpdir(), INLINE_HTML_PREFIX));
  const path = join(directory, `${toKebabCase(name) || 'page'}.html`);
  await writeFile(path, html);
  return { path, cleanup: () => rm(directory, { recursive: true, force: true }) };
};
