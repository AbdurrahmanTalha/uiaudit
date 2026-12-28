import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ICapturer, TProductContext } from '@uiaudit/core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createCapturer } from '../src/index';
import { optionsFor } from './helpers/index';

describe('HTTP error status', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'uiaudit-status-'));
  const options = optionsFor(cwd, { screenshots: false });
  let capturer: ICapturer;
  let missing: string;

  const flowTarget = (url: string, actions: string[]) => ({
    id: 'checkout',
    url,
    flow: {
      name: 'Checkout',
      goal: 'Pay',
      steps: [
        { page: 'start', do: actions },
        { page: 'end', do: [] },
      ],
    } as TProductContext['flows'][number],
  });

  beforeAll(async () => {
    capturer = createCapturer();
    writeFileSync(join(cwd, 'a.html'), '<p>Hello</p>');

    const served = await capturer.capture([{ id: 'a', url: 'a.html' }], options);
    missing = served.pages[0].url.replace('a.html', 'missing.html');
  });

  afterAll(async () => capturer.close());

  it('reports an error status instead of linting the error page', async () => {
    const result = await capturer.capture([{ id: 'missing', url: missing }], options);

    expect(result.pages).toEqual([]);
    expect(result.errors).toMatchObject([{ code: 'navigation-failed', target: 'missing' }]);
  });

  it('lints the error page when allowHttpErrors is set', async () => {
    const result = await capturer.capture([{ id: 'missing', url: missing }], { ...options, allowHttpErrors: true });

    expect(result.errors).toEqual([]);
    expect(result.pages).toHaveLength(1);
  });

  it('does not run a flow whose start url returns an error status', async () => {
    const result = await capturer.capture([flowTarget(missing, [])], options);

    expect(result.flows).toEqual([]);
    expect(result.errors).toMatchObject([{ code: 'navigation-failed', target: 'checkout' }]);
  });

  it('stops a flow when goto lands on an error status', async () => {
    const result = await capturer.capture([flowTarget('a.html', [`goto ${missing}`])], options);
    const steps = result.flows[0].steps;

    expect(steps).toHaveLength(1);
    expect(steps[0].error).toContain('HTTP 404');
  });
});
