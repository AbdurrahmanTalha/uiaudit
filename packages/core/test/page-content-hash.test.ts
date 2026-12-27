import { describe, expect, it } from 'vitest';
import { pageContentHash } from '../src/index';
import { makeNode, makePage } from './helpers/index';

describe('pageContentHash', () => {
  it('changes with computed styles even when the HTML does not', () => {
    const page = makePage('a', { nodes: [makeNode('a', 'n')] });
    const restyled = { ...page, nodes: [{ ...page.nodes[0], styles: { ...page.nodes[0].styles, fontSize: 20 } }] };

    expect(pageContentHash(restyled)).not.toBe(pageContentHash(page));
  });
});
