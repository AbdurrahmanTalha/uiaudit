import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ICaptureOptions, ICapturer, ISourceConfig, ITarget, IUiauditConfig } from '../src/index';
import { coreSourcesPlugin, lint, lintResultJsonSchema, lintResultSchema, resolveTargetArgs } from '../src/index';
import { makeNode, makePage, makePlugin, reportEveryNodeRule } from './helpers/index';

const recordingCapturer = () => {
  const calls: { targets: ITarget[]; options: ICaptureOptions }[] = [];

  const capturer: ICapturer = {
    capture: async (targets, options) => {
      calls.push({ targets, options });

      const pages = targets.flatMap((target) =>
        options.viewports.map((viewport) =>
          makePage(target.id, {
            url: target.url,
            viewport,
            nodes: [makeNode(target.id, 'n')],
            ...(target.file ? { file: target.file } : {}),
          }),
        ),
      );

      return { pages, flows: [], errors: [] };
    },
    close: async () => undefined,
  };

  return { capturer, calls };
};

const project = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'uiaudit-src-'));

  mkdirSync(join(dir, 'artifacts', 'nested'), { recursive: true });
  mkdirSync(join(dir, 'node_modules', 'x'), { recursive: true });
  writeFileSync(join(dir, 'artifacts', 'home.html'), '<p>home</p>');
  writeFileSync(join(dir, 'artifacts', 'nested', 'about.html'), '<p>about</p>');
  writeFileSync(join(dir, 'node_modules', 'x', 'skip.html'), '<p>skip</p>');

  return dir;
};

const plugin = makePlugin({ name: 'test', rules: [reportEveryNodeRule('test/a')] });

describe('core sources', () => {
  it('collects file targets via fast-glob and resolves viewports', async () => {
    const dir = project();
    const { capturer, calls } = recordingCapturer();

    const config: IUiauditConfig = {
      plugins: [plugin],
      rules: { 'test/a': 'warn' },
      sources: [{ use: 'files' }],
      viewports: ['mobile', 'desktop'],
    };

    const { result } = await lint({ cwd: dir, config, capturer });

    expect(calls[0]?.targets.map((target) => target.id)).toEqual(['artifacts/home', 'artifacts/nested/about']);
    expect(calls[0]?.targets[0]?.file).toBe(join(dir, 'artifacts', 'home.html'));
    expect(calls[0]?.options.viewports.map((viewport) => viewport.name)).toEqual(['mobile', 'desktop']);
    expect(result.summary.pages).toBe(4);
    expect(result.issues[0]?.location.file).toBeDefined();
  });

  it('lets explicit targets override configured sources', async () => {
    const { capturer, calls } = recordingCapturer();
    const config: IUiauditConfig = { plugins: [plugin], rules: { 'test/a': 'warn' }, sources: [{ use: 'files' }] };

    await lint({ cwd: project(), config, capturer, targets: [{ id: 'only', url: 'http://x/only' }] });
    expect(calls[0]?.targets.map((target) => target.id)).toEqual(['only']);
    expect(calls[0]?.options.viewports.map((viewport) => viewport.name)).toEqual(['desktop']);
  });

  it('builds url and flow targets from the config sources', async () => {
    const config: IUiauditConfig = {
      plugins: [plugin],
      baseUrl: 'http://clinic.test',
      sources: [
        {
          use: 'urls',
          urls: [
            { id: 'home', url: '/' },
            { id: 'pick', url: '/book/time', profile: null },
          ],
        },
        { use: 'flows', flows: [{ name: 'Book', steps: [{ page: 'home' }, { page: 'pick' }] }] },
      ],
    };

    const { capturer, calls } = recordingCapturer();

    await lint({ cwd: process.cwd(), config, capturer });

    expect(calls[0]?.targets.map((target) => [target.id, target.url])).toEqual([
      ['home', 'http://clinic.test/'],
      ['pick', 'http://clinic.test/book/time'],
      ['flow:Book', 'http://clinic.test/'],
    ]);

    expect(calls[0]?.targets[1]?.profile).toBeNull();
    expect(calls[0]?.targets[2]?.flow?.name).toBe('Book');
  });

  it('rejects options that no longer exist', async () => {
    const { capturer } = recordingCapturer();
    const run = (source: ISourceConfig) => lint({ cwd: process.cwd(), config: { sources: [source] }, capturer });

    await expect(run({ use: 'urls', fromContext: true })).rejects.toThrow(/fromContext/);
    await expect(run({ use: 'flows' })).rejects.toThrow(/flows: Required/);
  });

  it('validates source options and rejects unknown sources', async () => {
    const { capturer } = recordingCapturer();

    await expect(lint({ cwd: process.cwd(), config: { sources: [{ use: 'nope' }] }, capturer })).rejects.toThrow(
      /Unknown source 'nope'/,
    );

    await expect(
      lint({ cwd: process.cwd(), config: { sources: [{ use: 'urls', urls: [42] }] }, capturer }),
    ).rejects.toThrow(/Invalid options for source 'urls'/);

    await expect(lint({ cwd: process.cwd(), config: {} })).rejects.toThrow(/capturer or pre-captured snapshots/);
  });

  it('resolves CLI target arguments to files, folders and urls', async () => {
    const dir = project();

    const targets = await resolveTargetArgs(
      ['artifacts/home.html', 'artifacts/nested', 'https://example.com/pricing'],
      dir,
    );

    expect(targets.map((target) => target.id)).toEqual(['artifacts/home', 'artifacts/nested/about', 'pricing']);
  });

  it('exposes the core plugin with core prefix and sources', () => {
    expect(coreSourcesPlugin.prefixes).toEqual(['core']);
    expect(coreSourcesPlugin.sources?.map((source) => source.id)).toEqual(['urls', 'files', 'flows']);
  });
});

describe('lint result schema', () => {
  it('validates real results and publishes a JSON schema', async () => {
    const pages = [makePage('home', { nodes: [makeNode('home', 'a')] })];

    const { result } = await lint({
      cwd: process.cwd(),
      config: { plugins: [plugin], rules: { 'test/a': 'warn' } },
      snapshots: { pages },
    });

    expect(lintResultSchema.safeParse(result).success).toBe(true);

    const schema = lintResultJsonSchema as { definitions?: Record<string, { properties?: Record<string, unknown> }> };

    expect(Object.keys(schema.definitions?.ILintResult?.properties ?? {})).toContain('schemaVersion');
  });
});
