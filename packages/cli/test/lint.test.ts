import type { ILintResult } from '@uiaudit/core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { runCli } from '../src/index';
import type { ITestProject } from './helpers/index';
import { createProject, memoryIo } from './helpers/index';

describe('uiaudit lint', () => {
  let project: ITestProject;

  beforeEach(async () => {
    project = await createProject();
  });

  afterEach(async () => project.cleanup());

  it('exits 1 with errors and prints JSON issues', async () => {
    const memory = memoryIo(project.dir);
    const code = await runCli(['page.html', '--format', 'json'], memory.io);
    const result = JSON.parse(memory.out()) as ILintResult;

    expect(code).toBe(1);
    expect(result.schemaVersion).toBe(1);

    const ruleIds = result.issues.map((issue) => issue.ruleId);

    expect(ruleIds).toContain('test/empty-button');
    expect(ruleIds).toContain('test/long-text');
    expect(ruleIds).toContain('test/img-alt');
    expect(result.issues.find((issue) => issue.ruleId === 'test/empty-button')?.severity).toBe('error');
  });

  it('runs a single rule and honours --max-warnings', async () => {
    const relaxed = memoryIo(project.dir);

    expect(await runCli(['page.html', '--rule', 'test/long-text', '--format', 'json'], relaxed.io)).toBe(0);

    const result = JSON.parse(relaxed.out()) as ILintResult;

    expect(new Set(result.issues.map((issue) => issue.ruleId))).toEqual(new Set(['test/long-text']));

    const strict = memoryIo(project.dir);

    expect(await runCli(['page.html', '--rule', 'test/long-text', '--max-warnings', '0'], strict.io)).toBe(1);
  });

  it('shows only errors with --quiet', async () => {
    const memory = memoryIo(project.dir);
    const code = await runCli(['page.html', '--quiet', '--format', 'json'], memory.io);
    const result = JSON.parse(memory.out()) as ILintResult;

    expect(code).toBe(1);
    expect(result.issues.every((issue) => issue.severity === 'error')).toBe(true);
  });

  it('prints the stylish report by default', async () => {
    const memory = memoryIo(project.dir);

    await runCli(['page.html'], memory.io);
    expect(memory.out()).toContain('test/empty-button');
    expect(memory.out()).toContain('Button has no text');
  });

  it('logs progress to stderr unless --quiet is set', async () => {
    const memory = memoryIo(project.dir);

    await runCli(['page.html', '--format', 'json'], memory.io);
    expect(memory.err()).toBe('INFO: Starting browser\nINFO: [1/1] Capturing page (desktop)\nINFO: Running rules\n');
    expect(() => JSON.parse(memory.out())).not.toThrow();

    const quiet = memoryIo(project.dir);

    await runCli(['page.html', '--quiet'], quiet.io);
    expect(quiet.err()).toBe('');
  });

  it('reports a page that fails to load once, even with --quiet', async () => {
    for (const flags of [[], ['--quiet']]) {
      const memory = memoryIo(project.dir);

      await runCli(['http://127.0.0.1:1/', '--format', 'github', ...flags], memory.io);
      expect(memory.err().match(/ERR_/g)).toHaveLength(1);
      expect(memory.err()).toContain('ERROR: ');
    }
  }, 30000);

  it('exits 2 on config errors', async () => {
    const missing = memoryIo(project.dir);

    expect(await runCli(['page.html', '--config', 'nope.config.js'], missing.io)).toBe(2);
    expect(missing.err()).toMatch(/^ERROR: Config file not found: /);

    const unknownRule = memoryIo(project.dir);

    expect(await runCli(['page.html', '--rule', 'test/does-not-exist'], unknownRule.io)).toBe(2);
  });

  it('runs zero-config without a config file', async () => {
    const bare = await createProject({ config: false });

    try {
      const memory = memoryIo(bare.dir);
      const code = await runCli(['page.html', '--format', 'json'], memory.io);

      expect([0, 1]).toContain(code);
      expect(memory.err()).toContain('INFO: No config file found');
      expect((JSON.parse(memory.out()) as ILintResult).pages.length).toBe(1);
    } finally {
      await bare.cleanup();
    }
  });

  it('exits 2 when no page matches', async () => {
    const memory = memoryIo(project.dir);

    expect(await runCli(['missing/*.html'], memory.io)).toBe(2);
    expect(memory.err()).toContain('No pages matched');
  });
});
