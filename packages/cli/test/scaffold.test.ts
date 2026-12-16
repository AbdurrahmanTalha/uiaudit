import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { runCli } from '../src/index';
import { memoryIo } from './helpers/index';

describe('uiaudit new', () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'uiaudit-scaffold-'));
  });

  afterEach(async () => rm(dir, { recursive: true, force: true }));

  it('scaffolds a rule following the repo conventions', async () => {
    const memory = memoryIo(dir);

    expect(await runCli(['new', 'rule', 'acme/one-primary-button', '--scope', 'page'], memory.io)).toBe(0);

    const rule = await readFile(join(dir, 'src/rules/one-primary-button.ts'), 'utf8');

    expect(rule).toContain('export const onePrimaryButtonRule = defineRule<TOnePrimaryButtonOptions>');
    expect(rule).toContain("scope: 'page'");
    expect(rule).toContain('page(page) {');
    expect(rule).not.toMatch(/\/\/|\/\*/);

    expect(await readFile(join(dir, 'src/validators/one-primary-button.validators.ts'), 'utf8')).toContain(
      'export const onePrimaryButtonOptionsSchema',
    );

    expect(await readFile(join(dir, 'src/types/one-primary-button.types.ts'), 'utf8')).toContain(
      'export type TOnePrimaryButtonOptions',
    );

    expect(await readFile(join(dir, 'src/rules/index.ts'), 'utf8')).toBe("export * from './one-primary-button';\n");
    expect(await readFile(join(dir, 'test/one-primary-button.test.ts'), 'utf8')).toContain('new RuleTester');
    expect(existsSync(join(dir, 'docs/rules/one-primary-button.md'))).toBe(true);
  });

  it('appends to existing barrels and keeps existing files', async () => {
    await runCli(['new', 'rule', 'acme/first', '--scope', 'node'], memoryIo(dir).io);
    await runCli(['new', 'rule', 'acme/second', '--scope', 'site'], memoryIo(dir).io);

    const again = memoryIo(dir);

    await runCli(['new', 'rule', 'acme/second', '--scope', 'site'], again.io);

    expect(await readFile(join(dir, 'src/rules/index.ts'), 'utf8')).toBe(
      "export * from './first';\nexport * from './second';\n",
    );

    expect(again.out()).toContain('left unchanged');
  });

  it('rejects bad rule ids and scopes', async () => {
    expect(await runCli(['new', 'rule', 'NoPrefix'], memoryIo(dir).io)).toBe(2);
    expect(await runCli(['new', 'rule', 'acme/x', '--scope', 'galaxy'], memoryIo(dir).io)).toBe(2);
  });

  it('scaffolds a plugin package', async () => {
    const memory = memoryIo(dir);

    expect(await runCli(['new', 'plugin', 'acme'], memory.io)).toBe(0);

    const root = join(dir, 'uiaudit-plugin-acme');
    const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8')) as { name: string };

    expect(pkg.name).toBe('uiaudit-plugin-acme');

    expect(await readFile(join(root, 'src/plugin/plugin.ts'), 'utf8')).toContain(
      "recommended: { rules: { 'acme/example-rule': 'warn' } }",
    );

    expect(await readFile(join(root, 'src/index.ts'), 'utf8')).toContain('export default acmePlugin;');

    for (const folder of ['types', 'constants', 'validators', 'rules', 'plugin']) {
      expect(existsSync(join(root, 'src', folder, 'index.ts'))).toBe(true);
    }

    expect(existsSync(join(root, 'test/example-rule.test.ts'))).toBe(true);
  });
});
