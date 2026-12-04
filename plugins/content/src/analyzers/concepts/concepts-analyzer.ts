import { defineAnalyzer, stableHash } from '@uiaudit/core';
import type { IAnalyzerContext, IAuditSession } from '@uiaudit/core';
import { ANALYZER_VERSION, CONCEPTS_ANALYZER_ID, SITE_INDEX_ANALYZER_ID } from '../../constants/index.js';
import type { IClusterDraft, IConceptCluster, IConceptsAnalysis, ISiteIndex, TClusterStatus } from '../../types/index.js';
import { chooseCanonical, glossaryEntryFor, labelFor } from './canonical.js';
import { clusterVariants } from './clustering.js';
import { confirmClusters } from './confirmation.js';
import { createDistinctGuard } from './distinct-guard.js';
import { collectEvidence } from './evidence.js';

const toCluster = (draft: IClusterDraft, status: TClusterStatus, index: ISiteIndex, analyzerContext: IAnalyzerContext): IConceptCluster => {
  const glossary = glossaryEntryFor(draft.norms, analyzerContext.context);
  const canonical = chooseCanonical(draft, index, glossary);
  return {
    id: stableHash(draft.norms.join('|')),
    variants: Object.fromEntries(draft.norms.map((norm) => [norm, index.terms[norm] ?? []])),
    evidence: draft.evidence,
    status,
    canonical,
    label: labelFor(canonical, index, glossary),
    ...(draft.reason ? { reason: draft.reason } : {}),
    ...(glossary ? { glossaryTerm: glossary.term } : {}),
  };
};

export const buildConcepts = async (
  session: IAuditSession,
  index: ISiteIndex,
  analyzerContext: IAnalyzerContext,
): Promise<IConceptsAnalysis> => {
  const evidence = collectEvidence(index, analyzerContext.context);
  const clustering = clusterVariants(evidence, createDistinctGuard(analyzerContext.context));
  const confirmation = await confirmClusters(clustering.unconfirmed, session, index, analyzerContext.llm);
  const make = (status: TClusterStatus) => (draft: IClusterDraft) => toCluster(draft, status, index, analyzerContext);
  return {
    clusters: [
      ...[...clustering.confirmed, ...confirmation.confirmed].map(make('confirmed')),
      ...confirmation.candidates.map(make('candidate')),
      ...confirmation.distinct.map(make('distinct')),
    ],
  };
};

export const conceptsAnalyzer = defineAnalyzer<IConceptsAnalysis>({
  id: CONCEPTS_ANALYZER_ID,
  version: ANALYZER_VERSION,
  dependsOn: [SITE_INDEX_ANALYZER_ID],
  run: (session, deps, analyzerContext) => buildConcepts(session, deps[SITE_INDEX_ANALYZER_ID] as ISiteIndex, analyzerContext),
});
