import { describe, expect, it } from 'vitest';
import type { IPageSnapshot, IUINode } from '@uiaudit/core';
import { AXE_TARGETS_EXTRACTOR_ID, resolveAxeNodeId } from '@uiaudit/plugin-a11y';
import { renderSnapshot } from '@uiaudit/testing';
import a11yPlugin from '@uiaudit/plugin-a11y';
import { IMAGE_WITHOUT_ALT_PAGE } from './fixtures/index.js';

const nodeWith = (id: string, selector: string, attrs: Record<string, string> = {}): IUINode =>
  ({ id, selector, attrs } as IUINode);

const snapshotWith = (nodes: IUINode[], ext: Record<string, unknown> = {}): IPageSnapshot =>
  ({ pageId: 'home', nodes, ext } as IPageSnapshot);

describe('resolveAxeNodeId', () => {
  it('prefers the extracted target map', () => {
    const page = snapshotWith([nodeWith('n1', 'main > img')], { [AXE_TARGETS_EXTRACTOR_ID]: { img: 'n1' } });
    expect(resolveAxeNodeId(page, ['img'])).toBe('n1');
  });

  it('falls back to an identical selector', () => {
    expect(resolveAxeNodeId(snapshotWith([nodeWith('n2', 'main > img')]), ['main > img'])).toBe('n2');
  });

  it('falls back to an element id', () => {
    expect(resolveAxeNodeId(snapshotWith([nodeWith('n3', 'main > img', { id: 'logo' })]), ['#logo'])).toBe('n3');
  });

  it('returns undefined when nothing matches', () => {
    expect(resolveAxeNodeId(snapshotWith([]), ['.missing'])).toBeUndefined();
  });
});

describe('axe target extractor', () => {
  it('maps axe targets to captured node ids in the browser', async () => {
    const snapshot = await renderSnapshot(IMAGE_WITHOUT_ALT_PAGE, { a11y: true, extractors: a11yPlugin.extractors ?? [] });
    const map = snapshot.ext[AXE_TARGETS_EXTRACTOR_ID] ?? {};
    const image = snapshot.nodes.find((node) => node.tag === 'img');
    expect(image).toBeDefined();
    expect(Object.values(map)).toContain(image?.id);
  });
});
