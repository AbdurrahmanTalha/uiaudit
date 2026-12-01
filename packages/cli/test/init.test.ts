import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { runCli } from '../src/index.js';
import { createProject, memoryIo } from './helpers/index.js';
import type { ITestProject } from './helpers/index.js';

describe('uiaudit init', () => {
  let project: ITestProject;
  beforeEach(async () => {
    project = await createProject({ config: false });
  });
  afterEach(async () => project.cleanup());

  it('drafts config and context from a file', async () => {
    const memory = memoryIo(project.dir);
    expect(await runCli(['init', 'page.html', '--no-ai'], memory.io)).toBe(0);
    const context = parse(await readFile(join(project.dir, 'uiaudit.context.yaml'), 'utf8')) as {
      pages: { id: string; url: string; purpose?: string; primaryAction?: string }[];
      product: { name: string };
    };
    expect(context.pages).toEqual([{ id: 'page', url: 'page.html', purpose: 'Fixture page', primaryAction: 'Book now' }]);
    expect(context.product.name).toBe('Fixture page');
    const config = await readFile(join(project.dir, 'uiaudit.config.ts'), 'utf8');
    expect(config).toContain("context: './uiaudit.context.yaml'");
    expect(config).toContain("sources: [{ use: 'files', include: [\"page.html\"] }]");
    expect(await readFile(join(project.dir, '.gitignore'), 'utf8')).toContain('.uiaudit/auth/');
    const again = memoryIo(project.dir);
    await runCli(['init', 'page.html', '--no-ai'], again.io);
    expect(again.out()).toContain('Kept existing uiaudit.config.ts');
  });
});
