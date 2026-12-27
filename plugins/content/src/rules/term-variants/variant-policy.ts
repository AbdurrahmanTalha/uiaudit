import type { TGlossaryEntry } from '@uiaudit/core';
import type { IConceptCluster, IVariantPolicy } from '../../types/index';
import { groupOf, isAbbreviationOf, isShortenedForm, normalizeLooseTerm } from '../../utils/index';

const isDefinedInlineWith = (cluster: IConceptCluster, norm: string): boolean =>
  cluster.evidence.some((item) => item.kind === 'defined-inline' && (item.a === norm || item.b === norm));

const glossaryPolicy = (norm: string, canonical: string, entry: TGlossaryEntry): IVariantPolicy => {
  if (norm === canonical) {
    return { norm, status: 'canonical' };
  }

  if (entry.short !== undefined && normalizeLooseTerm(entry.short) === norm) {
    return { norm, status: 'short' };
  }

  if (entry.abbreviation !== undefined && normalizeLooseTerm(entry.abbreviation) === norm) {
    return { norm, status: 'abbreviation', abbreviationPolicy: entry.abbreviationPolicy };
  }

  return { norm, status: 'variant' };
};

const inferredPolicy = (norm: string, cluster: IConceptCluster, canonical: string): IVariantPolicy => {
  if (norm === canonical) {
    return { norm, status: 'canonical' };
  }

  const isAbbreviation = groupOf(cluster.variants, norm)?.[0]?.kind === 'abbreviation';

  if (isAbbreviation && (isAbbreviationOf(norm, canonical) || isDefinedInlineWith(cluster, norm))) {
    return { norm, status: 'abbreviation', abbreviationPolicy: 'define-first' };
  }

  if (!isAbbreviation && isShortenedForm(norm, canonical)) {
    return { norm, status: 'short' };
  }

  return { norm, status: 'variant' };
};

export const variantPolicies = (
  cluster: IConceptCluster,
  entry: TGlossaryEntry | undefined,
): Map<string, IVariantPolicy> => {
  const canonical = cluster.canonical ?? '';

  return new Map(
    Object.keys(cluster.variants).map((norm) => [
      norm,
      entry ? glossaryPolicy(norm, canonical, entry) : inferredPolicy(norm, cluster, canonical),
    ]),
  );
};
