import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startStaticServer } from '@uiaudit/capture';
import { chromium } from 'playwright';
import { FIXTURE_CASE_PREFIX, FIXTURE_TEMP_PREFIX } from '../constants/index';
import type { IFixtureHarness } from '../types/index';

let activeHarness: Promise<IFixtureHarness> | null = null;
let retainCount = 0;

const startHarness = async (): Promise<IFixtureHarness> => {
  const root = await mkdtemp(join(tmpdir(), FIXTURE_TEMP_PREFIX));
  const [browser, server] = await Promise.all([chromium.launch({ headless: true }), startStaticServer(root)]);
  let caseCounter = 0;

  return {
    browser,
    server,
    root,
    nextCaseDirectory: () => `${FIXTURE_CASE_PREFIX}${++caseCounter}`,
  };
};

export const acquireHarness = (): Promise<IFixtureHarness> => {
  activeHarness ??= startHarness();

  return activeHarness;
};

export const closeTestHarness = async (): Promise<void> => {
  const closing = activeHarness;

  activeHarness = null;

  if (!closing) {
    return;
  }

  const harness = await closing;

  await Promise.allSettled([harness.browser.close(), harness.server.close()]);
  await rm(harness.root, { recursive: true, force: true });
};

export const retainHarness = (): void => {
  retainCount += 1;
};

export const releaseHarness = async (): Promise<void> => {
  retainCount = Math.max(0, retainCount - 1);

  if (retainCount === 0) {
    await closeTestHarness();
  }
};
