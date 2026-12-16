import type { IAuditSession, IPageSnapshot } from '@uiaudit/core';
import { defineAnalyzer } from '@uiaudit/core';
import { ANALYZER_VERSION, READABILITY_ANALYZER_ID, READABLE_ROLES } from '../constants/index';
import type { IPageReadability, IReadabilityAnalysis, IUnitReadability } from '../types/index';
import { fleschKincaidGrade, primaryPages, textStatsOf } from '../utils/index';

const unitsOf = (page: IPageSnapshot): IUnitReadability[] =>
  page.text
    .filter((unit) => READABLE_ROLES.has(unit.role))
    .map((unit) => ({ unitId: unit.id, pageId: page.pageId, ...textStatsOf(unit.text) }));

const pageOf = (pageId: string, units: IUnitReadability[]): IPageReadability => {
  const totals = units.reduce(
    (sum, unit) => ({
      words: sum.words + unit.words,
      sentences: sum.sentences + unit.sentences,
      syllables: sum.syllables + unit.syllables,
    }),
    { words: 0, sentences: 0, syllables: 0 },
  );

  const sentences = Math.max(1, totals.sentences);

  return { pageId, ...totals, sentences, grade: fleschKincaidGrade({ ...totals, sentences }) };
};

export const measureReadability = (session: IAuditSession): IReadabilityAnalysis => {
  const analysis: IReadabilityAnalysis = { units: {}, pages: {} };

  for (const page of primaryPages(session)) {
    const units = unitsOf(page);

    for (const unit of units) {
      analysis.units[unit.unitId] = unit;
    }

    analysis.pages[page.pageId] = pageOf(page.pageId, units);
  }

  return analysis;
};

export const readabilityAnalyzer = defineAnalyzer<IReadabilityAnalysis>({
  id: READABILITY_ANALYZER_ID,
  version: ANALYZER_VERSION,
  run: (session) => measureReadability(session),
});
