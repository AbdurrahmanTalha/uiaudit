import { analyzeComponentClusters } from '@uiaudit/plugin-visual';
import { describe, expect, it } from 'vitest';
import { fakeNode, fakePage, fakeSession } from '../support/index';

const button = (id: string, height = 40, radius = 8, extra: { background?: string; w?: number } = {}) =>
  fakeNode(id, {
    tag: 'button',
    role: 'button',
    text: id,
    interactive: true,
    box: { x: 0, y: 0, w: extra.w ?? 100, h: height },
    styles: {
      borderRadius: `${radius}px`,
      padding: [8, 16, 8, 16],
      background: extra.background ?? 'rgb(255, 255, 255)',
    },
  });

describe('component-clusters analyzer', () => {
  it('clusters buttons across pages and finds the canonical style', () => {
    const session = fakeSession([
      fakePage({ pageId: 'a', nodes: [button('a1'), button('a2'), button('a3')] }),
      fakePage({ pageId: 'b', nodes: [button('b1'), button('b2'), button('b3', 38, 6)] }),
    ]);

    const clusters = analyzeComponentClusters(session);
    const cluster = clusters.byKey('button');

    expect(cluster?.nodes).toHaveLength(6);
    expect(cluster?.canonical.height).toBe('40px');

    const outliers = cluster!.outliers(0.3);

    expect(outliers).toHaveLength(1);
    expect(outliers[0]!.nodes.map((node) => node.id)).toEqual(['b3']);
    expect(outliers[0]!.diffFromCanonical()).toBe('height 38px → 40px, radius 6px → 8px');
  });

  it('treats large groups as real variants', () => {
    const session = fakeSession([
      fakePage({ pageId: 'a', nodes: [button('a'), button('b'), button('c', 32), button('d', 32)] }),
    ]);

    expect(analyzeComponentClusters(session).byKey('button')!.outliers(0.3)).toEqual([]);
  });

  it('keys clusters by data-component and by tag for textareas', () => {
    const card = fakeNode('card', { attrs: { 'data-component': 'card' } });
    const area = fakeNode('area', { tag: 'textarea', role: 'textbox' });
    const input = fakeNode('input', { tag: 'input', role: 'textbox' });

    const keys = analyzeComponentClusters(fakeSession([fakePage({ pageId: 'a', nodes: [card, area, input] })]))
      .all()
      .map((cluster) => cluster.key)
      .sort();

    expect(keys).toEqual(['component:card', 'textbox', 'textbox:textarea']);
  });

  it('separates clusters per viewport', () => {
    const session = fakeSession([
      fakePage({ pageId: 'a', nodes: [button('a')], viewport: 'mobile' }),
      fakePage({ pageId: 'a', nodes: [button('a')], viewport: 'desktop' }),
    ]);

    expect(
      analyzeComponentClusters(session)
        .all()
        .map((cluster) => cluster.viewport)
        .sort(),
    ).toEqual(['desktop', 'mobile']);
  });

  it('picks primary buttons by saturated fill and size', () => {
    const session = fakeSession([
      fakePage({
        pageId: 'a',
        nodes: [
          button('publish', 48, 8, { background: 'rgb(37, 99, 235)', w: 160 }),
          button('save', 40, 8, { background: 'rgb(243, 244, 246)' }),
          button('tiny', 24, 8, { background: 'rgb(37, 99, 235)', w: 40 }),
        ],
      }),
    ]);

    expect(
      analyzeComponentClusters(session)
        .primaryButtons('a')
        .map((node) => node.id),
    ).toEqual(['publish']);
  });
});
