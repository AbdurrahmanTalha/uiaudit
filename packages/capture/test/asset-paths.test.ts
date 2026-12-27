import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ICaptureOptions, ICapturer } from '@uiaudit/core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createCapturer } from '../src/index';

describe('local file assets', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'uiaudit-assets-'));
  let capturer: ICapturer;

  const options: ICaptureOptions = {
    cwd,
    viewports: [{ name: 'desktop', width: 1200, height: 800 }],
    extractors: [],
    context: null,
    outDir: join(cwd, 'out'),
    states: false,
    a11y: false,
    screenshots: false,
  };

  beforeAll(() => {
    capturer = createCapturer();
    mkdirSync(join(cwd, 'sub'));
    writeFileSync(join(cwd, 'styles.css'), 'p { font-size: 40px; }');
    writeFileSync(join(cwd, 'sub', 'local.css'), 'p { color: rgb(255, 0, 0); }');
    writeFileSync(
      join(cwd, 'sub', 'a.html'),
      '<link rel="stylesheet" href="../styles.css"><link rel="stylesheet" href="/local.css"><p>Hello</p>',
    );
  });

  afterAll(async () => capturer.close());

  it('loads CSS from a parent folder and from the page folder', async () => {
    const result = await capturer.capture([{ id: 'a', url: 'sub/a.html' }], options);
    const paragraph = result.pages[0].nodes.find((node) => node.tag === 'p');

    expect(paragraph?.styles).toMatchObject({ fontSize: 40, color: 'rgb(255, 0, 0)' });
  });
});
