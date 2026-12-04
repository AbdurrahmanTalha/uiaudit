import {
  FLESCH_OFFSET,
  FLESCH_SENTENCE_WEIGHT,
  FLESCH_SYLLABLE_WEIGHT,
  LEADING_Y_PATTERN,
  SENTENCE_SPLIT_PATTERN,
  SILENT_E_PATTERN,
  VOWEL_GROUP_PATTERN,
  WORD_PATTERN,
} from '../constants/index.js';

export const wordsOf = (text: string): string[] => text.match(WORD_PATTERN) ?? [];

export const countSyllables = (word: string): number => {
  const lower = word.toLowerCase().replace(/[^a-z]/g, '');
  if (lower.length <= 3) return 1;
  const trimmed = lower.replace(SILENT_E_PATTERN, '').replace(LEADING_Y_PATTERN, '');
  return Math.max(1, trimmed.match(VOWEL_GROUP_PATTERN)?.length ?? 1);
};

const sentenceCount = (text: string): number =>
  Math.max(1, text.split(SENTENCE_SPLIT_PATTERN).filter((sentence) => wordsOf(sentence).length > 0).length);

export const readingGrade = (text: string): number => {
  const words = wordsOf(text);
  if (words.length === 0) return 0;
  const syllables = words.reduce((total, word) => total + countSyllables(word), 0);
  const grade = FLESCH_SENTENCE_WEIGHT * (words.length / sentenceCount(text)) + FLESCH_SYLLABLE_WEIGHT * (syllables / words.length) - FLESCH_OFFSET;
  return Math.round(grade * 10) / 10;
};
