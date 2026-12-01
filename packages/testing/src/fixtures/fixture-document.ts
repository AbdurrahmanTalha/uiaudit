import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { FIXTURE_FILE_EXTENSION } from '../constants/index.js';
import type { IFixtureHarness, IFixtureLocation, TFixturePages } from '../types/index.js';

const HTML_ROOT_PATTERN = /<html[\s>]/i;
const HEAD_CLOSE_PATTERN = /<\/head>/i;

const styleTag = (css: string | undefined): string => (css ? `<style>${css}</style>` : '');

const wrapFragment = (pageId: string, html: string, css: string | undefined): string =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${pageId}</title>${styleTag(css)}</head><body>${html}</body></html>`;

const injectStyle = (html: string, css: string | undefined): string => {
  if (!css) return html;
  if (HEAD_CLOSE_PATTERN.test(html)) return html.replace(HEAD_CLOSE_PATTERN, `${styleTag(css)}</head>`);
  return `${styleTag(css)}${html}`;
};

export const toFixtureDocument = (pageId: string, html: string, css?: string): string =>
  HTML_ROOT_PATTERN.test(html) ? injectStyle(html, css) : wrapFragment(pageId, html, css);

export const fixtureFileName = (pageId: string): string => `${pageId}${FIXTURE_FILE_EXTENSION}`;

export const fixturePageUrl = (location: IFixtureLocation, pageId: string): string =>
  `${location.baseUrl}/${encodeURIComponent(fixtureFileName(pageId))}`;

export const writeFixturePages = async (harness: IFixtureHarness, pages: TFixturePages, css?: string): Promise<IFixtureLocation> => {
  const caseDirectory = harness.nextCaseDirectory();
  const directory = join(harness.root, caseDirectory);
  await mkdir(directory, { recursive: true });
  await Promise.all(
    Object.entries(pages).map(([pageId, html]) => writeFile(join(directory, fixtureFileName(pageId)), toFixtureDocument(pageId, html, css))),
  );
  return { directory, baseUrl: `${harness.server.url}/${caseDirectory}` };
};
