import type { IAnalyzerContext } from '@uiaudit/core';
import { defineAnalyzer, stableHash } from '@uiaudit/core';
import { ANALYZER_VERSION, CONCEPTS_ANALYZER_ID, SITE_INDEX_ANALYZER_ID } from '../../constants/index';
import type { IClusterDraft, IConceptCluster, IConceptsAnalysis, ISiteIndex, TClusterStatus } from '../../types/index';
import { groupOf } from '../../utils/index';
import { chooseCanonical, glossaryEntryFor, labelFor } from './canonical';
import { clusterVariants } from './clustering';
import { createDistinctGuard } from './distinct-guard';
import { collectEvidence } from './evidence';

const toCluster = (
  draft: IClusterDraft,
  status: TClusterStatus,
  index: ISiteIndex,
  analyzerContext: IAnalyzerContext,
): IConceptCluster => {
  const glossary = glossaryEntryFor(draft.norms, analyzerContext.context);
  const canonical = chooseCanonical(draft, index, glossary);

  return {
    id: stableHash(draft.norms.join('|')),
    variants: Object.fromEntries(draft.norms.map((norm) => [norm, groupOf(index.terms, norm) ?? []])),
    evidence: draft.evidence,
    status,
    canonical,
    label: labelFor(canonical, index, glossary),
    ...(draft.reason ? { reason: draft.reason } : {}),
    ...(glossary ? { glossaryTerm: glossary.term } : {}),
  };
};

export const buildConcepts = (index: ISiteIndex, analyzerContext: IAnalyzerContext): IConceptsAnalysis => {
  const evidence = collectEvidence(index, analyzerContext.context);
  const clustering = clusterVariants(evidence, createDistinctGuard(analyzerContext.context));
  const make = (status: TClusterStatus) => (draft: IClusterDraft) => toCluster(draft, status, index, analyzerContext);

  return {
    clusters: [
      ...clustering.confirmed.map(make('confirmed')),
      ...clustering.unconfirmed.flatMap((cluster) => cluster.strongParts).map(make('confirmed')),
      ...clustering.unconfirmed.map((cluster) => make('candidate')(cluster.draft)),
    ],
  };
};

export const conceptsAnalyzer = defineAnalyzer<IConceptsAnalysis>({
  id: CONCEPTS_ANALYZER_ID,
  version: ANALYZER_VERSION,
  dependsOn: [SITE_INDEX_ANALYZER_ID],
  run: (_session, deps, analyzerContext) => buildConcepts(deps[SITE_INDEX_ANALYZER_ID] as ISiteIndex, analyzerContext),
});
