import { chromium, type Page } from 'playwright';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { startStaticServer } from '../../src/index.js';
import type { IFixtureHarness } from '../types/index.js';

export const FIXTURES_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'fixtures');

export const createFixtureHarness = async (): Promise<IFixtureHarness> => {
  const browser = await chromium.launch();
  const server = await startStaticServer(FIXTURES_DIR);
  const pages: Page[] = [];
  return {
    browser,
    server,
    async open(name) {
      const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
      pages.push(page);
      await page.goto(`${server.url}/${name}`);
      return page;
    },
    async close() {
      await browser.close();
      await server.close();
    },
  };
};
