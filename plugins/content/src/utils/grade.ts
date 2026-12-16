import { FK_OFFSET, FK_SENTENCE_WEIGHT, FK_SYLLABLE_WEIGHT, GRADE_PRECISION } from '../constants/index';
import type { IRawTextStats, ITextStats } from '../types/index';
import { measureText } from './retext';

export const fleschKincaidGrade = (stats: IRawTextStats): number => {
  if (stats.words === 0) {
    return 0;
  }

  const grade =
    FK_SENTENCE_WEIGHT * (stats.words / stats.sentences) +
    FK_SYLLABLE_WEIGHT * (stats.syllables / stats.words) -
    FK_OFFSET;

  return Math.round(Math.max(0, grade) * GRADE_PRECISION) / GRADE_PRECISION;
};

export const textStatsOf = (text: string): ITextStats => {
  const stats = measureText(text);

  return { ...stats, grade: fleschKincaidGrade(stats) };
};
