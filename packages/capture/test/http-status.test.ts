import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ICaptureOptions, ICapturer } from '@uiaudit/core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createCapturer } from '../src/index';

describe('HTTP error status', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'uiaudit-status-'));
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
    writeFileSync(join(cwd, 'a.html'), '<p>Hello</p>');
  });

  afterAll(async () => capturer.close());

  it('reports an error status instead of linting the error page', async () => {
    const served = await capturer.capture([{ id: 'a', url: 'a.html' }], options);
    const missing = served.pages[0].url.replace('a.html', 'missing.html');

    const result = await capturer.capture([{ id: 'missing', url: missing }], options);

    expect(result.pages).toEqual([]);
    expect(result.errors).toMatchObject([{ code: 'navigation-failed', target: 'missing' }]);
  });
});
