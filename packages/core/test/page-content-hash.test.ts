import { describe, expect, it } from 'vitest';
import type { IPageSnapshot, IUINode } from '../src/index';
import { createSession, pageChangeHash, pageContentHash } from '../src/index';
import { makeNode, makePage, makeStyles, makeText } from './helpers/index';

const base = makePage('a', { nodes: [makeNode('a', 'n')], text: [makeText('a', 't', 'n', { text: 'Book' })] });

const withNode = (overrides: Partial<IUINode>): IPageSnapshot => ({
  ...base,
  nodes: [{ ...base.nodes[0], ...overrides } as IUINode],
});

const restyled = withNode({ styles: makeStyles({ fontSize: 20 }) });

const sourceEdits: [string, IPageSnapshot][] = [
  ['styles', restyled],
  ['attrs', withNode({ attrs: { id: 'other' } })],
  ['text units', { ...base, text: [makeText('a', 't', 'n', { text: 'Buy' })] }],
];

const captureDetails: [string, IPageSnapshot][] = [
  ['box', withNode({ box: { x: 1, y: 0, w: 100, h: 20 } })],
  ['states', withNode({ states: { hover: { color: '#000000' } } })],
  ['ext', { ...base, ext: { counts: new Map([['a', 1]]) } }],
];

const servedOn = (port: number): IPageSnapshot => {
  const origin = `http://127.0.0.1:${port}`;

  return {
    ...withNode({ attrs: { href: `${origin}/b.html` } }),
    url: `${origin}/a.html`,
    html: `<a href="${origin}/b">`,
  };
};

describe('page hashes', () => {
  it.each(sourceEdits)('change with %s', (_name, edited) => {
    expect(pageContentHash(edited)).not.toBe(pageContentHash(base));
    expect(pageChangeHash(edited)).not.toBe(pageChangeHash(base));
  });

  it.each(captureDetails)('only the cache hash changes with %s', (_name, edited) => {
    expect(pageContentHash(edited)).not.toBe(pageContentHash(base));
    expect(pageChangeHash(edited)).toBe(pageChangeHash(base));
  });

  it('ignore the port of the local server', () => {
    expect(pageContentHash(servedOn(1111))).toBe(pageContentHash(servedOn(2222)));
    expect(pageChangeHash(servedOn(1111))).toBe(pageChangeHash(servedOn(2222)));
  });

  it('work for file urls', () => {
    const file = { ...base, url: 'file:///tmp/a.html' };

    expect(pageChangeHash(file)).toBe(pageChangeHash(base));
  });

  it('accept circular and bigint extractor output', () => {
    const ext: Record<string, unknown> = { total: 1n };
    ext.self = ext;

    expect(() => pageContentHash({ ...base, ext })).not.toThrow();
  });

  it('feed the session hash for pages and flow steps', () => {
    const flow = (snapshot: IPageSnapshot) => ({
      name: 'f',
      goal: 'g',
      viewport: snapshot.viewport,
      steps: [{ pageId: 'a', snapshot }],
    });

    expect(createSession([restyled], [], null).hash).not.toBe(createSession([base], [], null).hash);
    expect(createSession([], [flow(restyled)], null).hash).not.toBe(createSession([], [flow(base)], null).hash);
  });
});
