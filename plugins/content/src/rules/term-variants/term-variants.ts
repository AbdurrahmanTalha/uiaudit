import { defineRule } from '@uiaudit/core';
import { glossaryEntryFor } from '../../analyzers/index';
import {
  CONCEPTS_ANALYZER_ID,
  CONTENT_CATEGORY,
  SITE_INDEX_ANALYZER_ID,
  TERM_VARIANTS_WHY,
} from '../../constants/index';
import type { IConceptCluster, IConceptsAnalysis, ISiteIndex, TTermVariantsOptions } from '../../types/index';
import { unique } from '../../utils/index';
import { termVariantsOptionsSchema } from '../../validators/index';
import {
  breakdownLines,
  conceptFix,
  conceptMessage,
  conceptWhy,
  shouldEscalate,
  variantBreakdown,
} from './concept-report';
import { judgeConcept } from './judge-occurrences';

export const termVariants = defineRule<TTermVariantsOptions>({
  meta: {
    id: 'content/term-variants',
    category: CONTENT_CATEGORY,
    description: 'One concept should have one name across the whole site.',
    defaultSeverity: 'error',
    scope: 'site',
    options: termVariantsOptionsSchema,
    uses: [SITE_INDEX_ANALYZER_ID, CONCEPTS_ANALYZER_ID],
    fixable: 'suggestion',
    docs: {
      why: TERM_VARIANTS_WHY,
      bad: '<nav><a href="/bulletins">Bulletins</a></nav><h1>Operation Bulletins</h1><p>Check the OB.</p>',
      good: '<nav><a href="/bulletins">Operation bulletins</a></nav><h1>Operation bulletins</h1><p>Check the Operation bulletin (OB).</p>',
    },
  },
  create(ctx) {
    const reportCluster = (cluster: IConceptCluster, index: ISiteIndex): void => {
      if (Object.keys(cluster.variants).length < ctx.options.minVariants) {
        return;
      }

      const judgement = judgeConcept(cluster, index, glossaryEntryFor(Object.keys(cluster.variants), ctx.context));

      const flagged = judgement.verdicts
        .filter((verdict) => verdict.problem !== null)
        .map((verdict) => verdict.occurrence);

      if (flagged.length === 0) {
        return;
      }

      const breakdown = variantBreakdown(cluster, judgement);

      ctx.report({
        message: conceptMessage(cluster),
        textIds: unique(flagged.map((occurrence) => occurrence.unitId)),
        nodeIds: unique(flagged.map((occurrence) => occurrence.nodeId)),
        pageIds: unique(flagged.map((occurrence) => occurrence.pageId)),
        why: conceptWhy(TERM_VARIANTS_WHY, ctx.context),
        fix: { kind: 'suggestion', text: conceptFix(cluster, judgement, breakdown) },
        key: cluster.id,
        ...(shouldEscalate(ctx.session, judgement) ? {} : { severity: 'warning' as const }),
        data: {
          concept: cluster.label,
          canonical: cluster.canonical,
          variants: breakdown,
          breakdown: breakdownLines(breakdown),
        },
      });
    };

    return {
      siteEnd() {
        const index = ctx.analysis<ISiteIndex>(SITE_INDEX_ANALYZER_ID);
        const concepts = ctx.analysis<IConceptsAnalysis>(CONCEPTS_ANALYZER_ID);

        for (const cluster of concepts.clusters.filter((candidate) => candidate.status === 'confirmed')) {
          reportCluster(cluster, index);
        }
      },
    };
  },
});
