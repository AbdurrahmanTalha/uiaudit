import type { ITextUnit, TProductContext } from '@uiaudit/core';
import { MIN_WORDS_FOR_READING_LEVEL, ROLE_WORD_LIMITS } from '../constants/index.js';
import type { IRewriteInput, IRewriteVerdict, TRewriteRejection } from '../types/index.js';
import { containsWord, missingFacts } from './facts.js';
import { readingGrade, wordsOf } from './reading-level.js';

const safePattern = (pattern: string): RegExp | null => {
  try {
    return new RegExp(pattern);
  } catch {
    return null;
  }
};

export const isLockedText = (unit: ITextUnit, context: TProductContext | null): boolean =>
  unit.locked ||
  (context?.locked ?? []).some((rule) => 'pattern' in rule && (safePattern(rule.pattern)?.test(unit.text) ?? false));

const usesAvoidedTerm = (original: string, rewrite: string, context: TProductContext | null): boolean =>
  (context?.glossary ?? []).some((entry) => entry.avoid.some((term) => containsWord(rewrite, term) && !containsWord(original, term)));

const targetGrade = (context: TProductContext | null): number | null => context?.audience.readingLevel ?? null;

const isTooHard = (rewrite: string, grade: number, target: number | null): boolean =>
  target !== null && wordsOf(rewrite).length >= MIN_WORDS_FOR_READING_LEVEL && grade > target;

const rejections = (input: IRewriteInput, grade: number, missing: number): TRewriteRejection[] => {
  const { unit, rewrite, context } = input;
  const checks: [boolean, TRewriteRejection][] = [
    [rewrite.trim().length === 0, 'empty'],
    [rewrite.trim() === unit.text.trim(), 'unchanged'],
    [isLockedText(unit, context), 'locked'],
    [missing > 0, 'missing-fact'],
    [wordsOf(rewrite).length > ROLE_WORD_LIMITS[unit.role], 'word-limit'],
    [isTooHard(rewrite, grade, targetGrade(context)), 'reading-level'],
    [usesAvoidedTerm(unit.text, rewrite, context), 'avoided-term'],
  ];
  return checks.filter(([failed]) => failed).map(([, reason]) => reason);
};

export const checkRewrite = (input: IRewriteInput): IRewriteVerdict => {
  const missing = missingFacts(input.unit.text, input.rewrite, input.context);
  const grade = readingGrade(input.rewrite);
  const reasons = rejections(input, grade, missing.length);
  return { accepted: reasons.length === 0, reasons, missingFacts: missing, readingLevel: grade };
};
