import type { TGlossaryEntry } from '@uiaudit/core';
import { NAVIGATION_ROLES, TITLE_ROLES } from '../../constants/index';
import type {
  IConceptCluster,
  IConceptJudgement,
  IOccurrenceVerdict,
  IPagePositions,
  ISiteIndex,
  ITermOccurrence,
  IVariantPolicy,
  TOccurrenceProblem,
} from '../../types/index';
import { definitionKey, hasPositionBefore, pagePositions } from './page-positions';
import { variantPolicies } from './variant-policy';

const placementProblem = (occurrence: ITermOccurrence): TOccurrenceProblem | null => {
  if (NAVIGATION_ROLES.has(occurrence.role)) {
    return 'in-navigation';
  }

  if (TITLE_ROLES.has(occurrence.role)) {
    return 'in-title';
  }

  return null;
};

const shortFormProblem = (occurrence: ITermOccurrence, positions: IPagePositions): TOccurrenceProblem | null =>
  placementProblem(occurrence) ??
  (hasPositionBefore(positions.fullTerm.get(occurrence.pageId), occurrence) ? null : 'before-full-term');

const abbreviationProblem = (
  occurrence: ITermOccurrence,
  policy: IVariantPolicy,
  positions: IPagePositions,
): TOccurrenceProblem | null => {
  if (policy.abbreviationPolicy === 'allowed') {
    return null;
  }

  if (policy.abbreviationPolicy === 'never') {
    return 'abbreviation-never';
  }

  return hasPositionBefore(positions.definitions.get(definitionKey(occurrence.pageId, occurrence.norm)), occurrence)
    ? null
    : 'undefined-abbreviation';
};

const problemOf = (
  occurrence: ITermOccurrence,
  policy: IVariantPolicy,
  positions: IPagePositions,
): TOccurrenceProblem | null => {
  if (policy.status === 'canonical') {
    return null;
  }

  if (policy.status === 'short') {
    return shortFormProblem(occurrence, positions);
  }

  if (policy.status === 'abbreviation') {
    return abbreviationProblem(occurrence, policy, positions);
  }

  return 'variant';
};

export const judgeConcept = (
  cluster: IConceptCluster,
  index: ISiteIndex,
  entry: TGlossaryEntry | undefined,
): IConceptJudgement => {
  const policies = variantPolicies(cluster, entry);
  const positions = pagePositions(cluster, index);

  const verdicts: IOccurrenceVerdict[] = Object.entries(cluster.variants).flatMap(([norm, occurrences]) => {
    const policy = policies.get(norm) ?? { norm, status: 'variant' as const };

    return occurrences.map((occurrence) => ({ occurrence, problem: problemOf(occurrence, policy, positions) }));
  });

  return { verdicts, policies };
};
