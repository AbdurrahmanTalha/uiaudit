import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { get } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ICapturer } from '@uiaudit/core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createCapturer, startStaticServer } from '../src/index';
import { optionsFor } from './helpers/index';

const statusOf = (url: string, path: string, host?: string): Promise<number | undefined> => {
  const { hostname, port } = new URL(url);

  return new Promise((done, fail) => {
    get({ hostname, port, path, ...(host ? { headers: { host } } : {}) }, (response) => {
      response.resume();
      done(response.statusCode);
    }).on('error', fail);
  });
};

describe('local file assets', () => {
  const parent = mkdtempSync(join(tmpdir(), 'uiaudit-assets-'));
  const cwd = join(parent, 'site');
  const sibling = join(parent, 'site-other');
  const options = optionsFor(cwd, { screenshots: false });
  let capturer: ICapturer;

  const paragraphStyles = async (url: string) => {
    const result = await capturer.capture([{ id: 'page', url }], options);
    const paragraph = result.pages[0].nodes.find((node) => node.tag === 'p');

    return { url: new URL(result.pages[0].url).pathname, styles: paragraph?.styles };
  };

  beforeAll(() => {
    capturer = createCapturer();

    for (const folder of [join(cwd, 'sub'), join(cwd, 'my docs #1'), join(cwd, '.git'), sibling]) {
      mkdirSync(folder, { recursive: true });
    }

    writeFileSync(join(parent, 'secret.txt'), 'secret');
    writeFileSync(join(cwd, '.env'), 'TOKEN=secret');
    writeFileSync(join(cwd, '.git', 'config'), 'secret');
    writeFileSync(join(cwd, 'styles.css'), 'p { font-size: 40px; }');
    writeFileSync(join(cwd, 'same.css'), 'p { color: rgb(0, 0, 255); }');
    writeFileSync(join(cwd, 'sub', 'same.css'), 'p { color: rgb(255, 0, 0); }');
    writeFileSync(
      join(cwd, 'sub', 'a.html'),
      '<link rel="stylesheet" href="../styles.css"><link rel="stylesheet" href="/same.css"><p>Hello</p>',
    );
    writeFileSync(join(cwd, 'my docs #1', '100%.html'), '<p>Encoded</p>');
    writeFileSync(join(sibling, 'b.html'), '<p>Outside</p>');
  });

  afterAll(async () => capturer.close());

  it('loads parent folder CSS, and takes root-absolute paths from the page folder', async () => {
    const page = await paragraphStyles('sub/a.html');

    expect(page.url).toBe('/__root__/sub/a.html');
    expect(page.styles).toMatchObject({ fontSize: 40, color: 'rgb(255, 0, 0)' });
  });

  it('encodes each path segment', async () => {
    const page = await paragraphStyles('my docs #1/100%.html');

    expect(page.url).toBe('/__root__/my%20docs%20%231/100%25.html');
  });

  it('serves a page outside the working directory from its own folder', async () => {
    const page = await paragraphStyles('../site-other/b.html');

    expect(page.url).toBe('/b.html');
  });

  it('refuses files above the root, dot files and other hosts', async () => {
    const server = await startStaticServer(cwd, join(cwd, 'sub'));

    expect(await statusOf(server.url, '/__root__/styles.css')).toBe(200);
    expect(await statusOf(server.url, '/%2e%2e%2fsecret.txt')).toBe(404);
    expect(await statusOf(server.url, '/__root__/%2e%2e%2fsecret.txt')).toBe(404);
    expect(await statusOf(server.url, '/__root__/.env')).toBe(404);
    expect(await statusOf(server.url, '/__root__/%2egit/config')).toBe(404);
    expect(await statusOf(server.url, '/a.html', 'attacker.example')).toBe(403);

    await server.close();
  });
});
