import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { capturePlugin, crawlSource, type IStaticServer, sitemapSource, startStaticServer } from '../src/index';
import { FIXTURES_DIR } from './helpers/index';

const SOURCE_CONTEXT = { cwd: process.cwd(), context: null };

describe('capture sources', () => {
  let site: IStaticServer;
  let sitemapServer: IStaticServer;

  beforeAll(async () => {
    site = await startStaticServer(join(FIXTURES_DIR, 'site'));

    const sitemapDir = mkdtempSync(join(tmpdir(), 'uiaudit-sitemap-'));

    sitemapServer = await startStaticServer(sitemapDir);

    writeFileSync(
      join(sitemapDir, 'sitemap.xml'),
      `<?xml version="1.0"?><sitemapindex><sitemap><loc>${sitemapServer.url}/pages.xml</loc></sitemap></sitemapindex>`,
    );

    writeFileSync(
      join(sitemapDir, 'pages.xml'),
      `<urlset><url><loc>${site.url}/</loc></url><url><loc> ${site.url}/about.html?x=1&amp;y=2 </loc></url><url><loc>${site.url}/docs/guide.html</loc></url></urlset>`,
    );
  });

  afterAll(async () => {
    await site.close();
    await sitemapServer.close();
  });

  it('exposes crawl and sitemap through the capture plugin', () => {
    expect(capturePlugin.prefixes).toEqual(['capture']);
    expect(capturePlugin.sources!.map((source) => source.id)).toEqual(['crawl', 'sitemap']);
  });

  it('crawls same-origin pages breadth first within depth', async () => {
    const targets = await crawlSource.targets({ depth: 2 }, { ...SOURCE_CONTEXT, baseUrl: `${site.url}/` });

    expect(targets.map((target) => target.url)).toEqual([
      `${site.url}/`,
      `${site.url}/about.html`,
      `${site.url}/docs/guide.html`,
      `${site.url}/team.html`,
    ]);

    expect(targets.map((target) => target.id)).toEqual(['home', 'about', 'docs-guide', 'team']);
  });

  it('respects the crawl limit', async () => {
    const targets = await crawlSource.targets(
      { start: '/', limit: 2, profile: null },
      { ...SOURCE_CONTEXT, baseUrl: site.url },
    );

    expect(targets).toHaveLength(2);
    expect(targets[0].profile).toBeNull();
  });

  it('reads sitemap indexes and url sets', async () => {
    const targets = await sitemapSource.targets({ url: `${sitemapServer.url}/sitemap.xml` }, SOURCE_CONTEXT);

    expect(targets.map((target) => target.url)).toEqual([
      `${site.url}/`,
      `${site.url}/about.html?x=1&y=2`,
      `${site.url}/docs/guide.html`,
    ]);

    expect(targets[1].id).toBe('about-x-1-y-2');
  });

  it('limits sitemap results', async () => {
    const targets = await sitemapSource.targets(
      { url: '/sitemap.xml', limit: 1 },
      { ...SOURCE_CONTEXT, baseUrl: sitemapServer.url },
    );

    expect(targets).toHaveLength(1);
  });
});
