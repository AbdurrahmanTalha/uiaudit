import { lint, presetKey } from '@uiaudit/core';
import visualPlugin, {
  analyzeComponentClusters,
  analyzeTokens,
  loadSuppliedTokens,
  PLUGIN_NAME,
  stylesExtractor,
} from '@uiaudit/plugin-visual';
import { closeTestHarness, renderSnapshot } from '@uiaudit/testing';
import { afterAll, describe, expect, it } from 'vitest';
import { fakeSession, REALISTIC_CSS, REALISTIC_HTML } from './support/index';

afterAll(() => closeTestHarness());

describe('visual plugin', () => {
  it('exposes rules, analyzers, extractor and a recommended preset covering every rule', () => {
    const ruleIds = (visualPlugin.rules ?? []).map((rule) => rule.meta.id);

    expect(ruleIds).toEqual([
      'color/near-duplicate',
      'spacing/off-scale',
      'type/scale-sprawl',
      'component/drift',
      'layout/near-alignment',
      'layout/sibling-spacing',
    ]);

    expect((visualPlugin.analyzers ?? []).map((analyzer) => analyzer.id)).toEqual(['tokens', 'component-clusters']);
    expect(Object.keys(visualPlugin.presets?.recommended?.rules ?? {})).toEqual(ruleIds);

    for (const rule of visualPlugin.rules ?? []) {
      expect(rule.meta.docs.why.length).toBeGreaterThan(20);
      expect(rule.meta.docs.good).toBeTruthy();
      expect(rule.meta.docs.bad).toBeTruthy();
      expect(visualPlugin.prefixes).toContain(rule.meta.id.split('/')[0]);
    }
  });

  it('extracts :root custom properties in a real browser', async () => {
    const snapshot = await renderSnapshot(REALISTIC_HTML, { css: REALISTIC_CSS, extractors: [stylesExtractor] });

    expect(snapshot.ext.styles?.rootVariables['--space-4']).toBe('16px');

    const session = fakeSession([snapshot]);
    const tokens = analyzeTokens(session, await loadSuppliedTokens(session, {}));

    expect(tokens.spacing.base).toBe(8);
    expect(tokens.describe('spacing', 16)).toBe('16px (--space-4)');

    expect(
      analyzeComponentClusters(session)
        .primaryButtons('index')
        .map((node) => node.text),
    ).toEqual(['New project']);
  });

  it('reports nothing on a consistent page with the recommended preset', async () => {
    const desktop = await renderSnapshot(REALISTIC_HTML, { css: REALISTIC_CSS, extractors: [stylesExtractor] });

    const mobile = await renderSnapshot(REALISTIC_HTML, {
      css: REALISTIC_CSS,
      extractors: [stylesExtractor],
      viewport: 'mobile',
    });

    const run = await lint({
      cwd: process.cwd(),
      config: { plugins: [visualPlugin], extends: [presetKey(PLUGIN_NAME, 'recommended')] },
      snapshots: { pages: [desktop, mobile] },
      baselinePath: false,
    });

    expect(run.result.issues.map((issue) => `${issue.ruleId}: ${issue.message}`)).toEqual([]);
    expect(run.result.rules.map((rule) => rule.id)).toContain('component/drift');
  });

  it('finds every kind of visual inconsistency on a sloppy page', async () => {
    const sloppy = REALISTIC_HTML.replace(
      '<li class="card"><h2>Reports</h2>',
      '<li class="card" style="padding:13px"><h2 style="font-size:19px">Reports</h2>',
    ).replace(
      '<button class="btn">Export</button>',
      '<button class="btn" style="border-radius:6px;background:#2462e9;color:#fff">Export</button><button class="btn">Share</button><button class="btn">Archive</button>',
    );

    const snapshot = await renderSnapshot(sloppy, { css: REALISTIC_CSS, extractors: [stylesExtractor] });

    const run = await lint({
      cwd: process.cwd(),
      config: { plugins: [visualPlugin], extends: [presetKey(PLUGIN_NAME, 'recommended')] },
      snapshots: { pages: [snapshot] },
      baselinePath: false,
    });

    const messages = run.result.issues.map((issue) => `${issue.ruleId}: ${issue.message}`);

    expect(messages).toEqual(
      expect.arrayContaining([
        expect.stringContaining('color/near-duplicate: #2462e9 is nearly identical to #2563eb'),
        expect.stringContaining('spacing/off-scale: padding 13px off the 8px spacing scale'),
        expect.stringContaining('type/scale-sprawl: Font sizes 19px and 20px are only 1px apart'),
        expect.stringContaining(
          'component/drift: 1 button(s) on index differ from the dominant button style (radius 6px → 8px)',
        ),
      ]),
    );

    const offScale = run.result.issues.find((issue) => issue.ruleId === 'spacing/off-scale');

    expect(offScale?.fix?.text).toContain('use 16px (--space-4)');
  });
});
