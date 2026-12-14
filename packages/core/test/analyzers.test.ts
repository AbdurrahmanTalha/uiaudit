import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { IAnalyzerDefinition, IUiauditConfig } from '../src/index';
import { clearAnalyzerMemoryCache, lint, orderAnalyzers } from '../src/index';
import { makeAnalyzer, makePage, makePlugin, makeRule } from './helpers/index';

const asMap = (analyzers: IAnalyzerDefinition<unknown>[]) =>
  new Map(analyzers.map((analyzer) => [analyzer.id, analyzer]));

describe('analyzers', () => {
  it('orders by dependsOn and detects cycles', () => {
    const a = makeAnalyzer('a', () => 1, ['b']);
    const b = makeAnalyzer('b', () => 2, ['c']);
    const c = makeAnalyzer('c', () => 3);

    expect(orderAnalyzers(['a'], asMap([a, b, c])).map((analyzer) => analyzer.id)).toEqual(['c', 'b', 'a']);

    const loop = makeAnalyzer('c', () => 3, ['a']);

    expect(() => orderAnalyzers(['a'], asMap([a, b, loop]))).toThrow(/cycle: a -> b -> c -> a/);
  });

  it('runs only used analyzers, passes deps, and caches by session hash', async () => {
    clearAnalyzerMemoryCache();

    const calls: string[] = [];

    const base = makeAnalyzer('base', () => {
      calls.push('base');

      return 10;
    });

    const derived = makeAnalyzer(
      'derived',
      (_session, deps) => {
        calls.push('derived');

        return (deps.base as number) * 2;
      },
      ['base'],
    );

    const unused = makeAnalyzer('unused', () => {
      calls.push('unused');

      return 0;
    });

    const rule = makeRule(
      'test/uses',
      (ctx) => ({ siteEnd: () => ctx.report({ message: `value ${ctx.analysis<number>('derived')}` }) }),
      { uses: ['derived'], scope: 'site' },
    );

    const config: IUiauditConfig = {
      plugins: [makePlugin({ name: 'test', rules: [rule], analyzers: [base, derived, unused] })],
      rules: { 'test/uses': 'warn' },
    };

    const pages = [makePage('home')];
    const first = await lint({ cwd: process.cwd(), config, snapshots: { pages } });

    await lint({ cwd: process.cwd(), config, snapshots: { pages } });
    expect(first.result.issues[0]?.message).toBe('value 20');
    expect(calls).toEqual(['base', 'derived']);
  });

  it('fails the run with a config error on analyzer cycles', async () => {
    const a = makeAnalyzer('a', () => 1, ['b']);
    const b = makeAnalyzer('b', () => 1, ['a']);
    const rule = makeRule('test/cyc', () => ({}), { uses: ['a'] });

    const config: IUiauditConfig = {
      plugins: [makePlugin({ name: 'test', rules: [rule], analyzers: [a, b] })],
      rules: { 'test/cyc': 'warn' },
    };

    await expect(lint({ cwd: process.cwd(), config, snapshots: { pages: [makePage('x')] } })).rejects.toThrow(
      /Analyzer dependency cycle/,
    );
  });

  it('reports analyzer failures as rule errors for rules that use them', async () => {
    clearAnalyzerMemoryCache();

    const broken = makeAnalyzer('broken', () => {
      throw new Error('nope');
    });

    const rule = makeRule(
      'test/broken',
      (ctx) => {
        ctx.analysis('broken');

        return {};
      },
      { uses: ['broken'] },
    );

    const config: IUiauditConfig = {
      plugins: [makePlugin({ name: 'test', rules: [rule], analyzers: [broken] })],
      rules: { 'test/broken': 'warn' },
    };

    const { result } = await lint({ cwd: process.cwd(), config, snapshots: { pages: [makePage('y')] } });

    expect(result.issues[0]).toMatchObject({
      ruleId: 'core/rule-error',
      message: "Rule 'test/broken' crashed: Analyzer 'broken' failed: nope",
    });
  });

  it('persists plain JSON results to the disk cache in cacheDir', async () => {
    const cacheDir = mkdtempSync(join(tmpdir(), 'uiaudit-cache-'));
    let runs = 0;

    const counted = makeAnalyzer('counted', () => {
      runs++;

      return { total: 7 };
    });

    const rule = makeRule(
      'test/disk',
      (ctx) => ({ siteEnd: () => ctx.report({ message: String(ctx.analysis<{ total: number }>('counted').total) }) }),
      { uses: ['counted'] },
    );

    const config: IUiauditConfig = {
      plugins: [makePlugin({ name: 'test', rules: [rule], analyzers: [counted] })],
      rules: { 'test/disk': 'warn' },
      cacheDir,
    };

    const pages = [makePage('disk')];

    clearAnalyzerMemoryCache();
    await lint({ cwd: process.cwd(), config, snapshots: { pages } });
    clearAnalyzerMemoryCache();

    const second = await lint({ cwd: process.cwd(), config, snapshots: { pages } });

    expect(runs).toBe(1);
    expect(second.result.issues[0]?.message).toBe('7');
  });
});
