import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import type { IRuleListing, IZodLike } from '../src/index';
import { describeOptions, runCli } from '../src/index';
import type { ITestProject } from './helpers/index';
import { createProject, memoryIo } from './helpers/index';

describe('explain and rules', () => {
  let project: ITestProject;

  beforeAll(async () => {
    project = await createProject();
  });

  afterAll(async () => project.cleanup());

  it('explains a rule with options and defaults', async () => {
    const memory = memoryIo(project.dir);

    expect(await runCli(['explain', 'test/long-text'], memory.io)).toBe(0);

    const text = memory.out();

    expect(text).toContain('test/long-text');
    expect(text).toContain('Why it matters');
    expect(text).toContain('maxWords: number (default 5)');
  });

  it('suggests rules when the id is unknown', async () => {
    const memory = memoryIo(project.dir);

    expect(await runCli(['explain', 'test/long'], memory.io)).toBe(2);
    expect(memory.err()).toContain('Unknown rule');
  });

  it('lists rules with their status', async () => {
    const memory = memoryIo(project.dir);

    expect(await runCli(['rules', '--json'], memory.io)).toBe(0);

    const rules = JSON.parse(memory.out()) as IRuleListing[];
    const byId = new Map(rules.map((rule) => [rule.id, rule]));

    expect(byId.get('test/empty-button')?.status).toBe('error');
    expect(byId.get('test/long-text')?.status).toBe('warning');
    expect(byId.get('test/img-alt')?.fixable).toBe('suggestion');

    const table = memoryIo(project.dir);

    await runCli(['rules'], table.io);
    expect(table.out()).toMatch(/test\/empty-button\s+error/);
  });

  it('describes zod option shapes', () => {
    const schema = z.object({
      base: z.number().default(8),
      mode: z.enum(['strict', 'loose']).optional(),
      names: z.array(z.string()).default([]),
      label: z.string().describe('shown text'),
    });

    const options = describeOptions(schema as unknown as IZodLike);

    expect(options).toEqual([
      { name: 'base', type: 'number', required: false, defaultValue: 8 },
      { name: 'mode', type: '"strict" | "loose"', required: false },
      { name: 'names', type: 'string[]', required: false, defaultValue: [] },
      { name: 'label', type: 'string', required: true, description: 'shown text' },
    ]);
  });
});
