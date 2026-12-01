import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import type { Browser, Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { lintPage, toBeConsistent, uiauditMatchers, viewportNameFor } from '../src/index.js';
import { createProject } from '../../cli/test/helpers/index.js';
import type { ITestProject } from '../../cli/test/helpers/index.js';
import type { IConsistencyAssertion } from './types/index.js';

expect.extend(uiauditMatchers);

describe('toBeConsistent', () => {
  let browser: Browser;
  let page: Page;
  let project: ITestProject;
  beforeAll(async () => {
    project = await createProject();
    browser = await chromium.launch();
    page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.setContent(await readFile(join(project.dir, 'page.html'), 'utf8'));
  });
  afterAll(async () => {
    await browser.close();
    await project.cleanup();
  });

  it('fails with a readable message when the page has errors', async () => {
    const result = await toBeConsistent.call({}, page, { cwd: project.dir });
    expect(result.pass).toBe(false);
    expect(result.message()).toContain('Button has no text');
    expect(result.message()).toContain('test/empty-button');
  });

  it('passes when the failing rule is turned off', async () => {
    const result = await toBeConsistent.call({}, page, { cwd: project.dir, rules: { 'test/empty-button': 'off' } });
    expect(result.pass).toBe(true);
    expect(result.actual.map((issue) => issue.ruleId)).not.toContain('test/empty-button');
  });

  it('works through expect.extend', async () => {
    const assertOn = (target: Page): IConsistencyAssertion => expect(target) as unknown as IConsistencyAssertion;
    await assertOn(page).not.toBeConsistent({ cwd: project.dir });
    await assertOn(page).toBeConsistent({ cwd: project.dir, rules: { 'test/empty-button': 'off' } });
  });

  it('fails on warnings when maxWarnings is 0', async () => {
    const run = await lintPage(page, { cwd: project.dir, rules: { 'test/empty-button': 'off' }, maxWarnings: 0 });
    expect(run.exitCode).toBe(1);
    expect(run.result.pages[0]?.viewport).toBe('desktop');
  });

  it('names viewports from the page width', () => {
    expect(viewportNameFor(375)).toBe('mobile');
    expect(viewportNameFor(800)).toBe('tablet');
    expect(viewportNameFor(1440)).toBe('desktop');
  });
});
