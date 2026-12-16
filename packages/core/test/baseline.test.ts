import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { IUiauditConfig } from '../src/index';
import { applyBaseline, lint, loadBaseline, saveBaseline } from '../src/index';
import { makeNode, makePage, makePlugin, reportEveryNodeRule } from './helpers/index';

const config: IUiauditConfig = {
  plugins: [makePlugin({ name: 'test', rules: [reportEveryNodeRule('test/a')] })],
  rules: { 'test/a': 'error' },
};

describe('baseline', () => {
  it('saves fingerprints and filters them on later runs', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'uiaudit-baseline-'));
    const path = join(dir, 'nested', 'baseline.json');
    const before = makePage('home', { nodes: [makeNode('home', 'a')] });
    const first = await lint({ cwd: dir, config, snapshots: { pages: [before] } });

    expect(first.exitCode).toBe(1);
    await saveBaseline(path, first.result.issues);

    expect(JSON.parse(readFileSync(path, 'utf8'))).toEqual({
      schemaVersion: 1,
      fingerprints: [first.result.issues[0]?.fingerprint],
    });

    const after = makePage('home', {
      nodes: [makeNode('home', 'a', { box: { x: 5, y: 9, w: 100, h: 20 } }), makeNode('home', 'b')],
    });

    const second = await lint({ cwd: dir, config, baselinePath: path, snapshots: { pages: [after] } });

    expect(second.result.issues.map((issue) => issue.location.nodeIds[0])).toEqual(['b']);
    expect(second.result.summary.baselined).toBe(1);

    const ignored = await lint({
      cwd: dir,
      config: { ...config, baseline: path },
      baselinePath: false,
      snapshots: { pages: [after] },
    });

    expect(ignored.result.issues).toHaveLength(2);

    const fromConfig = await lint({
      cwd: dir,
      config: { ...config, baseline: 'nested/baseline.json' },
      snapshots: { pages: [after] },
    });

    expect(fromConfig.result.issues).toHaveLength(1);
  });

  it('loads missing files as empty and accepts plain arrays', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'uiaudit-baseline-'));

    expect((await loadBaseline(join(dir, 'missing.json'))).size).toBe(0);
    writeFileSync(join(dir, 'arr.json'), '["x","y"]');
    expect([...(await loadBaseline(join(dir, 'arr.json')))]).toEqual(['x', 'y']);
    writeFileSync(join(dir, 'bad.json'), '{"fingerprints": 3}');
    await expect(loadBaseline(join(dir, 'bad.json'))).rejects.toThrow(/Invalid baseline/);
  });

  it('never baselines rule errors', () => {
    const issue = { ruleId: 'core/rule-error', fingerprint: 'f' } as never;

    expect(applyBaseline([issue], new Set(['f'])).kept).toHaveLength(1);
  });
});
