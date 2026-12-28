import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_BASELINE_FILE, PAGE_HASHES_FILE } from '../src/constants/index';
import { runCli } from '../src/index';
import type { ITestProject } from './helpers/index';
import { createProject, memoryIo } from './helpers/index';

describe('fix, baseline and audit', () => {
  let project: ITestProject;

  beforeEach(async () => {
    project = await createProject();
  });

  afterEach(async () => project.cleanup());

  it('previews and applies html fixes', async () => {
    const preview = memoryIo(project.dir);

    expect(await runCli(['fix', 'page.html', '--dry-run'], preview.io)).toBe(0);
    expect(preview.err()).toContain('page.html: 1 fix would be applied');
    expect(await readFile(join(project.dir, 'page.html'), 'utf8')).not.toContain('alt=');

    const apply = memoryIo(project.dir);

    expect(await runCli(['fix', 'page.html'], apply.io)).toBe(0);
    expect(await readFile(join(project.dir, 'page.html'), 'utf8')).toContain('alt=""');
  });

  it('saves a baseline so later runs report only new issues', async () => {
    const save = memoryIo(project.dir);

    expect(await runCli(['baseline', 'save', 'page.html'], save.io)).toBe(0);
    expect(save.err()).toContain('Saved 3 issue fingerprint(s)');
    expect(existsSync(join(project.dir, '.uiaudit/baseline.json'))).toBe(true);

    const after = memoryIo(project.dir);

    expect(await runCli(['page.html', '--format', 'json'], after.io)).toBe(0);
    expect(JSON.parse(after.out()).summary.baselined).toBe(3);
  });

  it('audits only changed pages', async () => {
    expect(await runCli(['baseline', 'save', 'page.html'], memoryIo(project.dir).io)).toBe(0);

    const unchanged = memoryIo(project.dir);

    expect(await runCli(['audit', 'page.html', '--changed'], unchanged.io)).toBe(0);
    expect(unchanged.err()).toContain('audit: PASS · 0 changed of 1 page(s)');

    const page = join(project.dir, 'page.html');

    await writeFile(
      page,
      (await readFile(page, 'utf8')).replace('<h1>Book a room</h1>', '<h1>Book a room</h1><button></button>'),
    );

    const changed = memoryIo(project.dir);

    expect(await runCli(['audit', 'page.html', '--changed'], changed.io)).toBe(1);
    expect(changed.err()).toContain('audit: FAIL · 1 changed of 1 page(s)');
  });

  it('does not save a baseline when a page cannot be captured', async () => {
    const memory = memoryIo(project.dir);

    expect(await runCli(['baseline', 'save', 'http://127.0.0.1:1/'], memory.io)).toBe(2);
    expect(memory.err()).toContain('Baseline not saved');
    expect(existsSync(join(project.dir, DEFAULT_BASELINE_FILE))).toBe(false);
    expect(existsSync(join(project.dir, PAGE_HASHES_FILE))).toBe(false);
  });

  it('reports FAIL from audit when a page cannot be captured', async () => {
    const memory = memoryIo(project.dir);

    expect(await runCli(['audit', 'http://127.0.0.1:1/'], memory.io)).toBe(2);
    expect(memory.err()).toContain('audit: FAIL');
  });

  it('treats a stylesheet-only edit as a changed page', async () => {
    const stylesheet = join(project.dir, 'styles.css');

    await writeFile(join(project.dir, 'styled.html'), '<link rel="stylesheet" href="styles.css"><h1>Rooms</h1>');
    await writeFile(stylesheet, 'h1 { font-size: 32px; }');
    expect(await runCli(['baseline', 'save', 'styled.html'], memoryIo(project.dir).io)).toBe(0);
    await writeFile(stylesheet, 'h1 { font-size: 20px; }');

    const changed = memoryIo(project.dir);

    await runCli(['audit', 'styled.html', '--changed'], changed.io);
    expect(changed.err()).toContain('1 changed of 1 page(s)');
  });

  it('explains how to upgrade an old page hash file', async () => {
    expect(await runCli(['baseline', 'save', 'page.html'], memoryIo(project.dir).io)).toBe(0);
    await writeFile(join(project.dir, '.uiaudit/baseline-pages.json'), '{"schemaVersion":1,"pages":{}}');

    const memory = memoryIo(project.dir);

    expect(await runCli(['audit', 'page.html', '--changed'], memory.io)).toBe(2);
    expect(memory.err()).toContain('page hash format has changed');
  });

  it('fails audit --changed without a saved baseline', async () => {
    const memory = memoryIo(project.dir);

    expect(await runCli(['audit', 'page.html', '--changed'], memory.io)).toBe(2);
    expect(memory.err()).toContain('uiaudit baseline save');
  });
});
