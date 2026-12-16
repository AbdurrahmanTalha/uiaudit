import { defineAnalyzer, type IAuditSession } from '@uiaudit/core';
import { COLOR_GROUP_DELTA_E, TOKENS_ANALYZER_ID } from '../../constants/index';
import type { INamedToken, ISuppliedTokens, ITokenAnalysis, TTokenKind } from '../../types/index';
import { tallyUsages } from '../../utils/index';
import { tokensSettingsSchema } from '../../validators/index';
import { groupColors } from './color-groups';
import { buildNumericScale, buildSpacingScale } from './numeric-scale';
import { loadSuppliedTokens } from './supplied-tokens';
import { describeTokenValue, findTokenName } from './token-lookup';
import {
  collectColorSamples,
  collectFontFamilySamples,
  collectFontSizeSamples,
  collectRadiusSamples,
  collectSpacingSamples,
} from './token-samples';

const suppliedValues = (tokens: readonly INamedToken[], kind: TTokenKind): number[] =>
  tokens
    .filter((token) => token.kind === kind && typeof token.value === 'number')
    .map((token) => token.value as number);

const suppliedColorKeys = (tokens: readonly INamedToken[]): string[] =>
  tokens.filter((token) => token.kind === 'color').map((token) => String(token.value));

export const analyzeTokens = (session: IAuditSession, supplied: ISuppliedTokens): ITokenAnalysis => {
  const colorUsages = tallyUsages(collectColorSamples(session));
  const colorGroups = (threshold: number) => groupColors(colorUsages, suppliedColorKeys(supplied.tokens), threshold);

  return {
    supplied,
    colors: { usages: colorUsages, groups: colorGroups(COLOR_GROUP_DELTA_E) },
    fontSizes: buildNumericScale(
      'fontSize',
      tallyUsages(collectFontSizeSamples(session)),
      suppliedValues(supplied.tokens, 'fontSize'),
    ),
    spacing: buildSpacingScale(tallyUsages(collectSpacingSamples(session)), suppliedValues(supplied.tokens, 'spacing')),
    radii: buildNumericScale(
      'radius',
      tallyUsages(collectRadiusSamples(session)),
      suppliedValues(supplied.tokens, 'radius'),
    ),
    fontFamilies: tallyUsages(collectFontFamilySamples(session)),
    colorGroups,
    tokenFor: (kind, value) => findTokenName(supplied.tokens, kind, value),
    describe: (kind, value) => describeTokenValue(supplied.tokens, kind, value),
  };
};

export const tokensAnalyzer = defineAnalyzer<ITokenAnalysis>({
  id: TOKENS_ANALYZER_ID,
  version: 1,
  run: async (session, _deps, ctx) => {
    const settings = tokensSettingsSchema.parse(ctx.settings ?? {});

    return analyzeTokens(session, await loadSuppliedTokens(session, settings));
  },
});
