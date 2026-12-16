import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { analyzeTokens, loadSuppliedTokens, parseDtcgTokens, tokensAnalyzer } from '@uiaudit/plugin-visual';
import { describe, expect, it } from 'vitest';
import { fakeNode, fakePage, fakeSession } from '../support/index';

const textNode = (id: string, fontSize: number, color = 'rgb(0, 0, 0)', fontFamily = 'Inter, sans-serif') =>
  fakeNode(id, { text: id, styles: { fontSize, color, fontFamily } });

const NO_TOKENS = { source: 'none' as const, tokens: [] };

describe('tokens analyzer', () => {
  it('groups near-identical colours across pages with the most used as canonical', () => {
    const session = fakeSession([
      fakePage({ pageId: 'a', nodes: [textNode('a1', 16, '#3b82f6'), textNode('a2', 16, '#3b82f6')] }),
      fakePage({ pageId: 'b', nodes: [textNode('b1', 16, '#3a80f4'), textNode('b2', 16, '#ef4444')] }),
    ]);

    const analysis = analyzeTokens(session, NO_TOKENS);
    const blue = analysis.colors.groups.find((group) => group.canonical.value === '#3b82f6');

    expect(blue?.members.map((member) => member.value)).toEqual(['#3a80f4']);
    expect(blue?.canonical.pageIds).toEqual(['a']);
    expect(analysis.colors.groups.find((group) => group.canonical.value === '#ef4444')?.members).toEqual([]);
  });

  it('ignores transparent colours and honours a custom grouping threshold', () => {
    const session = fakeSession([
      fakePage({
        pageId: 'a',
        nodes: [
          textNode('a1', 16, '#3b82f6'),
          textNode('a2', 16, '#2563eb'),
          fakeNode('bg', { styles: { background: 'transparent' } }),
        ],
      }),
    ]);

    const analysis = analyzeTokens(session, NO_TOKENS);

    expect(analysis.colors.usages.map((usage) => usage.value).sort()).toEqual(['#2563eb', '#3b82f6']);
    expect(analysis.colorGroups(2.5).every((group) => group.members.length === 0)).toBe(true);
    expect(analysis.colorGroups(20).some((group) => group.members.length === 1)).toBe(true);
  });

  it('detects an 8px spacing base and flags rare near values', () => {
    const spaced = (id: string, padding: number) =>
      fakeNode(id, { styles: { padding: [padding, padding, padding, padding] } });

    const session = fakeSession([
      fakePage({
        pageId: 'a',
        nodes: [
          spaced('a', 16),
          spaced('b', 16),
          spaced('c', 8),
          spaced('d', 8),
          spaced('e', 24),
          spaced('f', 24),
          spaced('g', 15),
        ],
      }),
    ]);

    const { spacing } = analyzeTokens(session, NO_TOKENS);

    expect(spacing.base).toBe(8);
    expect(spacing.system).toEqual([8, 16, 24]);
    expect(spacing.near.map((near) => [near.value, near.nearest])).toEqual([[15, 16]]);
  });

  it('falls back to a 4px base when values are multiples of 4 but not 8', () => {
    const spaced = (id: string, gap: number) => fakeNode(id, { styles: { gap } });

    const session = fakeSession([
      fakePage({ pageId: 'a', nodes: [spaced('a', 4), spaced('b', 12), spaced('c', 20), spaced('d', 8)] }),
    ]);

    expect(analyzeTokens(session, NO_TOKENS).spacing.base).toBe(4);
  });

  it('skips symmetric auto-centering margins', () => {
    const centered = fakeNode('wrap', { styles: { margin: [0, 312, 0, 312] } });
    const session = fakeSession([fakePage({ pageId: 'a', nodes: [centered] })]);

    expect(analyzeTokens(session, NO_TOKENS).spacing.usages).toEqual([]);
  });

  it('counts font sizes, families and radii', () => {
    const session = fakeSession([
      fakePage({
        pageId: 'a',
        nodes: [
          textNode('a', 16),
          textNode('b', 16, '#000', '"Georgia", serif'),
          textNode('c', 24),
          fakeNode('r', { styles: { borderRadius: '6px 6px 0px 0px' } }),
          fakeNode('p', { styles: { borderRadius: '50%' } }),
        ],
      }),
    ]);

    const analysis = analyzeTokens(session, NO_TOKENS);

    expect(analysis.fontSizes.usages.map((usage) => [usage.value, usage.count])).toEqual([
      [16, 2],
      [24, 1],
    ]);

    expect(analysis.fontFamilies.map((usage) => usage.value)).toEqual(['inter', 'georgia']);
    expect(analysis.radii.usages.map((usage) => usage.value)).toEqual([6]);
  });

  it('reads :root custom properties from the styles extract and names suggestions', async () => {
    const ext = {
      styles: {
        rootVariables: {
          '--color-primary': '#3b82f6',
          '--space-4': '16px',
          '--radius-md': '0.5rem',
          '--font-size-lg': '20px',
        },
      },
    };

    const session = fakeSession([fakePage({ pageId: 'a', nodes: [textNode('a', 16, '#3a80f4')], ext })]);
    const supplied = await loadSuppliedTokens(session, {});

    expect(supplied.source).toBe('root-variables');

    const analysis = analyzeTokens(session, supplied);

    expect(analysis.describe('spacing', 16)).toBe('16px (--space-4)');
    expect(analysis.tokenFor('radius', 8)).toBe('--radius-md');
    expect(analysis.tokenFor('fontSize', 20)).toBe('--font-size-lg');
    expect(analysis.describe('color', 'rgb(59, 130, 246)')).toBe('#3b82f6 (--color-primary)');
    expect(analysis.colors.groups[0]?.canonical.value).toBe('#3b82f6');
    expect(analysis.colors.groups[0]?.members.map((member) => member.value)).toEqual(['#3a80f4']);
    expect(analysis.spacing.system).toContain(16);
  });

  it('parses DTCG files with inherited types, aliases and object dimensions', async () => {
    const document = {
      color: { $type: 'color', brand: { $value: '#3b82f6' }, link: { $value: '{color.brand}' } },
      space: { $type: 'dimension', '2': { $value: '8px' }, '4': { $value: { value: 1, unit: 'rem' } } },
      radius: { md: { $type: 'dimension', $value: '6px' } },
      font: { body: { $type: 'fontFamily', $value: ['Inter', 'sans-serif'] } },
    };

    expect(parseDtcgTokens(document)).toEqual([
      { name: '--color-brand', kind: 'color', value: '#3b82f6' },
      { name: '--color-link', kind: 'color', value: '#3b82f6' },
      { name: '--space-2', kind: 'spacing', value: 8 },
      { name: '--space-4', kind: 'spacing', value: 16 },
      { name: '--radius-md', kind: 'radius', value: 6 },
      { name: '--font-body', kind: 'fontFamily', value: 'Inter, sans-serif' },
    ]);

    const directory = await mkdtemp(join(tmpdir(), 'uiaudit-tokens-'));

    await writeFile(join(directory, 'tokens.json'), JSON.stringify(document));

    const session = fakeSession([fakePage({ pageId: 'a', nodes: [] })]);

    const analysis = await tokensAnalyzer.run(
      session,
      {},
      { context: null, settings: { file: 'tokens.json', cwd: directory } },
    );

    expect(analysis.supplied.source).toBe('dtcg');
    expect(analysis.describe('spacing', 8)).toBe('8px (--space-2)');
  });
});
