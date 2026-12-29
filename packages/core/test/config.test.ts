import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadConfig, loadContext, parseVoiceRules, resolveViewports, UiauditConfigError } from '../src/index';

const tempDir = (): string => mkdtempSync(join(tmpdir(), 'uiaudit-config-'));

describe('loadConfig', () => {
  it('returns an empty config when no file exists', async () => {
    expect(await loadConfig(tempDir())).toEqual({ config: {}, path: null });
  });

  it('walks up parent directories to the nearest config', async () => {
    const root = tempDir();
    const nested = join(root, 'apps', 'web', 'src');

    mkdirSync(nested, { recursive: true });
    writeFileSync(join(root, 'uiaudit.config.json'), JSON.stringify({ maxWarnings: 1 }));
    writeFileSync(join(root, 'apps', 'web', 'uiaudit.config.json'), JSON.stringify({ maxWarnings: 2 }));

    const loaded = await loadConfig(nested);

    expect(loaded.path).toBe(join(root, 'apps', 'web', 'uiaudit.config.json'));
    expect(loaded.config.maxWarnings).toBe(2);
  });

  it('loads JSON config', async () => {
    const dir = tempDir();

    writeFileSync(join(dir, 'uiaudit.config.json'), JSON.stringify({ rules: { 'a/b': 'warn' }, maxWarnings: 3 }));

    const loaded = await loadConfig(dir);

    expect(loaded.path).toBe(join(dir, 'uiaudit.config.json'));
    expect(loaded.config.maxWarnings).toBe(3);
  });

  it('loads TypeScript config through jiti and prefers .ts', async () => {
    const dir = tempDir();

    writeFileSync(
      join(dir, 'uiaudit.config.ts'),
      "const viewports: string[] = ['mobile'];\nexport default { viewports };\n",
    );

    writeFileSync(join(dir, 'uiaudit.config.json'), '{}');

    const loaded = await loadConfig(dir);

    expect(loaded.path).toBe(join(dir, 'uiaudit.config.ts'));
    expect(loaded.config.viewports).toEqual(['mobile']);
  });

  it('loads .mts and explicit paths', async () => {
    const dir = tempDir();

    writeFileSync(join(dir, 'custom.mts'), 'export default { baseUrl: "http://x.test" };\n');
    expect((await loadConfig(dir, 'custom.mts')).config.baseUrl).toBe('http://x.test');
  });

  it('rejects missing explicit files and invalid shapes', async () => {
    const dir = tempDir();

    await expect(loadConfig(dir, 'nope.json')).rejects.toBeInstanceOf(UiauditConfigError);
    writeFileSync(join(dir, 'uiaudit.config.json'), JSON.stringify({ rulez: {} }));
    await expect(loadConfig(dir)).rejects.toThrow(/Invalid config/);
    writeFileSync(join(dir, 'uiaudit.config.json'), JSON.stringify({ rules: { 'a/b': 'loud' } }));
    await expect(loadConfig(dir)).rejects.toThrow(/rules\.a\/b/);
  });
});

describe('loadContext', () => {
  it('parses YAML with defaults', async () => {
    const dir = tempDir();

    writeFileSync(
      join(dir, 'ctx.yaml'),
      'product:\n  name: ClinicBook\nglossary:\n  - term: Book\n    avoid: [Reserve]\n',
    );

    const context = await loadContext('ctx.yaml', dir);

    expect(context.product.name).toBe('ClinicBook');
    expect(context.audience.readingLevel).toBe(8);
    expect(context.glossary[0]?.abbreviationPolicy).toBe('define-first');
  });

  it('reports invalid context files clearly', async () => {
    const dir = tempDir();

    writeFileSync(join(dir, 'ctx.yaml'), 'audience:\n  readingLevel: high\n');
    await expect(loadContext('ctx.yaml', dir)).rejects.toThrow(/audience\.readingLevel/);
  });

  it('says where pages and flows moved to', async () => {
    const dir = tempDir();

    writeFileSync(join(dir, 'ctx.yaml'), 'pages: []\nflows: []\n');
    await expect(loadContext('ctx.yaml', dir)).rejects.toThrow(/pages, flows now belong in uiaudit\.config/);
  });
});

describe('parseVoiceRules', () => {
  it('reads case and person rules', () => {
    expect(parseVoiceRules(['Sentence case for buttons and headings', 'Address the user as "you"'])).toEqual({
      buttonCase: 'sentence',
      headingCase: 'sentence',
      person: 'you',
    });
  });

  it('scopes case rules to the element mentioned', () => {
    expect(parseVoiceRules(['Title case for headings'])).toEqual({ headingCase: 'title' });

    expect(parseVoiceRules(['Use sentence case everywhere'])).toEqual({
      buttonCase: 'sentence',
      headingCase: 'sentence',
    });
  });
});

describe('resolveViewports', () => {
  it('defaults to desktop and resolves presets', () => {
    expect(resolveViewports().map((viewport) => viewport.name)).toEqual(['desktop']);

    expect(resolveViewports(['mobile', { name: 'wide', width: 2000, height: 1000 }]).map((v) => v.width)).toEqual([
      390, 2000,
    ]);
  });
});
