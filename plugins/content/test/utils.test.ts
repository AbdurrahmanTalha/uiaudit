import {
  appendTo,
  applyCase,
  breaksCase,
  extractTerms,
  findDefinitions,
  isAbbreviationOf,
  isInfoPresent,
  isShortenedForm,
  normalizeTerm,
  textStatsOf,
  urlKey,
} from '@uiaudit/plugin-content';
import { describe, expect, it } from 'vitest';

describe('appendTo', () => {
  it('groups words that match built-in object properties', () => {
    const groups: Record<string, number[]> = {};

    appendTo(groups, 'constructor', 1);
    appendTo(groups, 'constructor', 2);

    expect(groups.constructor).toEqual([1, 2]);
  });
});

describe('term relations', () => {
  it('matches abbreviations to their initials, skipping stop words', () => {
    expect(isAbbreviationOf('OB', 'Operation Bulletin')).toBe(true);
    expect(isAbbreviationOf('OBs', 'operation bulletin')).toBe(true);
    expect(isAbbreviationOf('DH', 'Department of Health')).toBe(true);
    expect(isAbbreviationOf('OB', 'Bulletin')).toBe(false);
  });

  it('treats a trailing head noun as a shortened form', () => {
    expect(isShortenedForm('bulletin', 'operation bulletin')).toBe(true);
    expect(isShortenedForm('operation', 'operation bulletin')).toBe(false);
    expect(isShortenedForm('operation bulletin', 'operation bulletin')).toBe(false);
  });
});

describe('term extraction', () => {
  it('normalises plural phrases and abbreviations', () => {
    expect(normalizeTerm('Operation Bulletins', 'phrase')).toBe('operation bulletin');
    expect(normalizeTerm('OBs', 'abbreviation')).toBe('OB');
  });

  it('finds noun phrases and abbreviations with offsets', () => {
    const terms = extractTerms('Read the latest Operation Bulletin (OB) today.', 'body');

    expect(terms.map((term) => term.text)).toEqual(['Operation Bulletin', 'OB']);
    expect(terms[1]?.offset).toBe(36);
  });

  it('drops a leading action verb from button labels', () => {
    expect(extractTerms('View OB', 'button').map((term) => term.text)).toEqual(['OB']);
  });

  it('ignores shouting headings as abbreviations', () => {
    expect(extractTerms('OPEN EVERY DAY', 'heading').filter((term) => term.kind === 'abbreviation')).toEqual([]);
  });

  it('finds inline definitions in both directions', () => {
    const found = findDefinitions('Each Operation Bulletin (OB) is short. The OB (Operation Bulletin) too.');

    expect(found.map((definition) => [definition.phrase, definition.abbreviation])).toEqual([
      ['Operation Bulletin', 'OB'],
      ['Operation Bulletin', 'OB'],
    ]);
  });
});

describe('casing', () => {
  const none = new Set<string>();

  it('detects and fixes sentence case', () => {
    expect(breaksCase('Book An Appointment', 'sentence', none)).toBe(true);
    expect(breaksCase('Book an appointment with the GP', 'sentence', none)).toBe(false);
    expect(applyCase('Book An Appointment', 'sentence', none)).toBe('Book an appointment');
  });

  it('detects and fixes title case', () => {
    expect(breaksCase('Your appointments', 'title', none)).toBe(true);
    expect(applyCase('book an appointment', 'title', none)).toBe('Book an Appointment');
  });
});

describe('helpers', () => {
  it('computes a Flesch-Kincaid grade', () => {
    expect(textStatsOf('The cat sat on the mat.').grade).toBeLessThan(3);

    expect(
      textStatsOf('Administrative irregularities necessitate comprehensive organisational reconsideration.').grade,
    ).toBeGreaterThan(15);
  });

  it('detects required information by category or wording', () => {
    expect(isInfoPresent('price', 'Total: £40')).toBe(true);
    expect(isInfoPresent('date', 'See you on 6 June')).toBe(true);
    expect(isInfoPresent('clinic address', 'Come to 1 High Street')).toBe(true);
    expect(isInfoPresent('cancellation policy', 'Read our cancellation policy')).toBe(true);
    expect(isInfoPresent('price', 'Nothing here')).toBe(false);
  });

  it('builds comparable url keys', () => {
    expect(urlKey('http://localhost:3000/bulletins/index.html#top')).toBe(urlKey('http://localhost:3000/bulletins/'));
  });
});
