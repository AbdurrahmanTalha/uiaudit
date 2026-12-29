import { describe, expect, it } from 'vitest';
import { parseSelectorList, parseSimpleSelector, selectorMatches } from '../src/index';

const target = { tag: 'BUTTON', attrs: { id: 'save', class: 'card primary', 'data-x': '1' } };

const matches = (raw: string): boolean => {
  const selector = parseSimpleSelector(raw);

  return selector !== null && selectorMatches(selector, target);
};

describe('simple selectors', () => {
  it('matches tags, ids, classes and attributes', () => {
    const selectors = ['*', 'button', 'button#save', 'button.card.primary', '[data-x]', '[data-x=1]', '[data-x="1"]'];

    expect(selectors.filter((selector) => !matches(selector))).toEqual([]);
  });

  it('rejects targets that differ', () => {
    const selectors = ['a', '#other', '.missing', '[title]', '[data-x=2]', "button[data-x='2']"];

    expect(selectors.filter(matches)).toEqual([]);
  });

  it('does not parse selectors it cannot evaluate', () => {
    expect(parseSimpleSelector('div > p')).toBeNull();
    expect(parseSimpleSelector('a:hover')).toBeNull();
    expect(parseSimpleSelector('  ')).toBeNull();
    expect(parseSelectorList('.card, div p')).toBeNull();
    expect(parseSelectorList('.card, #save')).toHaveLength(2);
  });
});
