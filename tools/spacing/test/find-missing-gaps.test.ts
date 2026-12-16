import { describe, expect, it } from 'vitest';
import { findMissingGaps, insertGaps } from '../src/index';

const format = (text: string): string => insertGaps(text, findMissingGaps('sample.ts', text));

describe('findMissingGaps', () => {
  it('separates declarations, blocks and returns', () => {
    const input = [
      'const run = (items: number[]) => {',
      '  const total = items.length;',
      '  const first = items[0];',
      '  if (total === 0) {',
      '    return 0;',
      '  }',
      '  console.log(first);',
      '  return total;',
      '};',
      '',
    ].join('\n');

    expect(format(input)).toBe(
      [
        'const run = (items: number[]) => {',
        '  const total = items.length;',
        '  const first = items[0];',
        '',
        '  if (total === 0) {',
        '    return 0;',
        '  }',
        '',
        '  console.log(first);',
        '',
        '  return total;',
        '};',
        '',
      ].join('\n'),
    );
  });

  it('keeps single-line statements of the same kind together', () => {
    const input = ['const run = () => {', '  first();', '  second();', '};', ''].join('\n');

    expect(findMissingGaps('sample.ts', input)).toEqual([]);
  });

  it('leaves top-level statements alone', () => {
    const input = ['export const A = 1;', 'export const B = {', '  c: 2,', '};', ''].join('\n');

    expect(findMissingGaps('sample.ts', input)).toEqual([]);
  });
});
