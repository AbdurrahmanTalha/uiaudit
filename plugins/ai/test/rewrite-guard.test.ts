import { describe, expect, it } from 'vitest';
import { checkRewrite, extractFacts, isLockedText, readingGrade } from '@uiaudit/plugin-ai';
import { fixtureContext, fixtureTextUnit } from './fixtures/index.js';

const context = fixtureContext();

describe('extractFacts', () => {
  it('finds prices, dates, numbers, names and glossary terms', () => {
    const facts = extractFacts('Book your appointment with Dr Patel on 6 June for £45.', context);
    const byKind = (kind: string) => facts.filter((fact) => fact.kind === kind).map((fact) => fact.value);
    expect(byKind('price')).toEqual(['£45']);
    expect(byKind('date')).toEqual(['6 June']);
    expect(byKind('number')).toEqual(['6', '45']);
    expect(byKind('name')).toEqual(expect.arrayContaining(['Dr', 'Patel', 'June']));
    expect(byKind('glossary')).toEqual(['Book', 'Appointment']);
  });
});

describe('checkRewrite', () => {
  const unit = fixtureTextUnit('body', 'Your appointment costs £45 on 6 June.');

  it('discards a rewrite that drops a price', () => {
    const verdict = checkRewrite({ unit, rewrite: 'Your appointment is on 6 June.', context });
    expect(verdict.accepted).toBe(false);
    expect(verdict.reasons).toContain('missing-fact');
    expect(verdict.missingFacts.map((fact) => fact.value)).toContain('£45');
  });

  it('accepts a rewrite that keeps every fact and fits the rules', () => {
    const verdict = checkRewrite({ unit, rewrite: 'The appointment on 6 June costs £45.', context });
    expect(verdict).toMatchObject({ accepted: true, reasons: [] });
  });

  it('never rewrites locked text', () => {
    const locked = fixtureTextUnit('body', 'Terms apply to every booking.');
    expect(isLockedText(locked, context)).toBe(true);
    expect(checkRewrite({ unit: locked, rewrite: 'Terms apply to all bookings.', context }).reasons).toContain('locked');
    expect(checkRewrite({ unit: fixtureTextUnit('body', 'Hello there', true), rewrite: 'Hi there', context }).reasons).toContain('locked');
  });

  it('enforces the word limit for the role', () => {
    const button = fixtureTextUnit('button', 'Submit');
    expect(checkRewrite({ unit: button, rewrite: 'Book your appointment with us right now please', context }).reasons).toContain('word-limit');
  });

  it('rejects rewrites above the target reading level', () => {
    const rewrite = 'Prospective patients necessitating consultation appointments should communicate electronically regarding availability.';
    expect(readingGrade(rewrite)).toBeGreaterThan(8);
    expect(checkRewrite({ unit: fixtureTextUnit('body', 'Get in touch'), rewrite, context }).reasons).toContain('reading-level');
  });

  it('rejects rewrites that introduce an avoided glossary term', () => {
    expect(checkRewrite({ unit: fixtureTextUnit('button', 'Submit'), rewrite: 'Reserve now', context }).reasons).toContain('avoided-term');
  });
});
