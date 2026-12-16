import { defineRule } from '@uiaudit/core';
import { COMPONENT_CLUSTERS_ANALYZER_ID, PHYSICAL_CATEGORY, RULE_IDS } from '../constants/index';
import type { IComponentCluster, IComponentClusters, IStyleGroup, TComponentDriftOptions } from '../types/index';
import { componentDriftOptionsSchema } from '../validators/index';

const pageIdsOf = (group: IStyleGroup): string[] => [...new Set(group.nodes.map((node) => node.pageId))];

const driftMessage = (cluster: IComponentCluster, group: IStyleGroup): string => {
  const pages = pageIdsOf(group);
  const where = pages.length === 1 ? `on ${pages[0]}` : `on ${pages.length} pages`;

  return `${group.nodes.length} ${cluster.role}(s) ${where} differ from the dominant ${cluster.role} style (${group.diffFromCanonical()})`;
};

export const componentDrift = defineRule<TComponentDriftOptions>({
  meta: {
    id: RULE_IDS.componentDrift,
    category: PHYSICAL_CATEGORY,
    description: 'Components of the same type should share one style.',
    defaultSeverity: 'warning',
    scope: 'site',
    options: componentDriftOptionsSchema,
    uses: [COMPONENT_CLUSTERS_ANALYZER_ID],
    fixable: 'suggestion',
    docs: {
      why: 'Similar-looking controls that differ slightly make the interface feel unpolished and less predictable.',
      bad: '<button style="border-radius: 6px; height: 38px">Save</button> <button style="border-radius: 8px; height: 40px">Cancel</button>',
      good: '<button class="btn">Save</button> <button class="btn">Cancel</button>',
    },
  },
  create(ctx) {
    return {
      siteEnd() {
        for (const cluster of ctx.analysis<IComponentClusters>(COMPONENT_CLUSTERS_ANALYZER_ID).all()) {
          for (const group of cluster.outliers(ctx.options.variantShare)) {
            ctx.report({
              message: driftMessage(cluster, group),
              nodeIds: group.nodes.map((node) => node.id),
              pageIds: pageIdsOf(group),
              fix: {
                kind: 'suggestion',
                text: `Match the dominant ${cluster.role} style: ${group.diffFromCanonical()}.`,
              },
              data: {
                cluster: cluster.key,
                viewport: cluster.viewport,
                signature: group.signature,
                canonical: cluster.canonical,
              },
              key: `${cluster.viewport}:${cluster.key}:${Object.values(group.signature).join('|')}`,
            });
          }
        }
      },
    };
  },
});
