import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BrowserNotInstalledError, createCapturer } from '../src/index';
import { FIXTURES_DIR } from './helpers/index';

const captureBasicPage = (capturer: ReturnType<typeof createCapturer>) =>
  capturer.capture([{ id: 'basic', url: 'basic.html' }], {
    cwd: FIXTURES_DIR,
    viewports: [{ name: 'desktop', width: 1200, height: 800 }],
    extractors: [],
    context: null,
    outDir: mkdtempSync(join(tmpdir(), 'uiaudit-missing-browser-')),
    states: false,
    a11y: false,
  });

describe('launching without a usable browser', () => {
  afterEach(() => vi.restoreAllMocks());

  it('explains how to install Chromium and still closes cleanly', async () => {
    vi.spyOn(chromium, 'launch').mockRejectedValue(new Error("browserType.launch: Executable doesn't exist at /x"));

    const capturer = createCapturer();

    await expect(captureBasicPage(capturer)).rejects.toThrow(BrowserNotInstalledError);
    await expect(capturer.close()).resolves.toBeUndefined();
  });

  it('passes other launch failures through and still closes cleanly', async () => {
    vi.spyOn(chromium, 'launch').mockRejectedValue(new Error('sandbox failure'));

    const capturer = createCapturer();

    await expect(captureBasicPage(capturer)).rejects.toThrow('sandbox failure');
    await expect(capturer.close()).resolves.toBeUndefined();
  });
});
