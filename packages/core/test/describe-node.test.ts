import { describe, expect, it } from 'vitest';
import { describeNode } from '../src/index';
import { makeNode, makePage } from './helpers/index';

describe('describeNode', () => {
  it('uses the tag, id, classes and own text', () => {
    const node = makeNode('home', 'save', {
      tag: 'button',
      text: 'Save',
      attrs: { id: 'save', class: 'btn  primary' },
    });

    expect(describeNode(node, null)).toEqual({ tag: 'button', id: 'save', classes: ['btn', 'primary'], text: 'Save' });
  });

  it('falls back to a label attribute', () => {
    const node = makeNode('home', 'photo', { tag: 'img', attrs: { alt: 'Clinic entrance' } });

    expect(describeNode(node, null)).toEqual({ tag: 'img', classes: [], text: 'Clinic entrance' });
  });

  it('borrows text from descendants when the element has none, without repeating nested text', () => {
    const card = makeNode('home', 'card');
    const body = makeNode('home', 'body', { parentId: 'card' });
    const link = makeNode('home', 'link', { parentId: 'body', text: 'Read more' });
    const icon = makeNode('home', 'icon', { parentId: 'link', text: 'more' });
    const other = makeNode('home', 'other', { text: 'Elsewhere' });
    const page = makePage('home', { nodes: [card, body, link, icon, other] });

    expect(describeNode(card, page).text).toBe('Read more');
  });

  it('shortens long text', () => {
    const { text } = describeNode(makeNode('home', 'long', { text: 'x'.repeat(200) }), null);

    expect(text).toHaveLength(80);
    expect(text.endsWith('…')).toBe(true);
  });
});
