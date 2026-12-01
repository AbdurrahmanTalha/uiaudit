import { defineRule } from '@uiaudit/core';
import type { IUINode } from '@uiaudit/core';
import {
  COMMUNICATIONAL_CATEGORY,
  COMPONENT_SIGNATURE_PROPERTIES,
  HOVER_FEEDBACK_PROPERTIES,
  INCONSISTENT_HOVER_RULE_ID,
} from '../constants/index.js';
import type { TInconsistentHoverOptions } from '../types/index.js';
import { groupBy, isDisabled, isRendered, pickStyles, truncateLabel, unique } from '../utils/index.js';
import { inconsistentHoverOptionsSchema } from '../validators/index.js';

const componentSignature = (node: IUINode): string =>
  JSON.stringify([node.role ?? node.tag, Math.round(node.box.h), ...COMPONENT_SIGNATURE_PROPERTIES.map((key) => node.styles[key])]);

const hoverSignature = (node: IUINode): string => JSON.stringify(pickStyles(node.states?.hover ?? {}, HOVER_FEEDBACK_PROPERTIES));

const describeHover = (node: IUINode): string => {
  const changed = pickStyles(node.states?.hover ?? {}, HOVER_FEEDBACK_PROPERTIES).map(([key]) => key);
  return changed.length > 0 ? `changes ${changed.join(', ')}` : 'no hover change';
};

const isHoverCandidate = (node: IUINode): boolean =>
  node.interactive && node.states?.hover !== undefined && !isDisabled(node) && isRendered(node);

const pageCount = (nodes: IUINode[]): number => unique(nodes.map((node) => node.pageId)).length;

const byPopularity = (first: IUINode[], second: IUINode[]): number =>
  pageCount(second) - pageCount(first) ||
  second.length - first.length || hoverSignature(second[0] as IUINode).length - hoverSignature(first[0] as IUINode).length;

const labelsOf = (nodes: IUINode[]): string =>
  unique(nodes.map((node) => `"${truncateLabel(node.text.trim())}"`)).slice(0, 3).join(', ');

export const inconsistentHover = defineRule<TInconsistentHoverOptions>({
  meta: {
    id: INCONSISTENT_HOVER_RULE_ID,
    category: COMMUNICATIONAL_CATEGORY,
    description: 'Elements that look the same should react to hover the same way.',
    defaultSeverity: 'warning',
    scope: 'site',
    options: inconsistentHoverOptionsSchema,
    requires: ['states'],
    fixable: 'suggestion',
    docs: {
      why: 'When identical-looking controls respond differently to the pointer, users stop trusting the feedback.',
      bad: '<a class="card-link">One</a> highlights on hover, <a class="card-link plain">Two</a> does not',
      good: 'Every .card-link uses the same :hover rule.',
    },
  },
  create(ctx) {
    const reportOutliers = (group: IUINode[]): void => {
      const behaviours = [...groupBy(group, hoverSignature).values()].sort(byPopularity);
      const [canonical, ...outliers] = behaviours;
      if (!canonical) return;
      const kind = canonical[0]?.role ?? canonical[0]?.tag ?? 'element';
      for (const outlier of outliers) {
        ctx.report({
          message: `${outlier.length} ${kind}(s) ${labelsOf(outlier)} ${describeHover(outlier[0] as IUINode)} on hover, unlike ${canonical.length} matching ${kind}(s) that ${describeHover(canonical[0] as IUINode)}`,
          nodeIds: outlier.map((node) => node.id),
          pageIds: unique(outlier.map((node) => node.pageId)),
          fix: { kind: 'suggestion', text: `Give these ${kind}s the same :hover style as the others.` },
          key: `${componentSignature(outlier[0] as IUINode)}|${hoverSignature(outlier[0] as IUINode)}`,
        });
      }
    };
    return {
      siteEnd() {
        for (const viewport of ctx.session.viewports()) {
          const pages = ctx.session.pages.filter((page) => page.viewport.name === viewport);
          const candidates = pages.flatMap((page) => page.nodes.filter(isHoverCandidate));
          for (const group of groupBy(candidates, componentSignature).values()) {
            if (group.length >= ctx.options.minGroupSize) reportOutliers(group);
          }
        }
      },
    };
  },
});
