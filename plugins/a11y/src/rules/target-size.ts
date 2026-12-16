import type { IPageSnapshot, IUINode } from '@uiaudit/core';
import { defineRule, isDisabled, isRendered } from '@uiaudit/core';
import {
  ACCESSIBILITY_CATEGORY,
  INLINE_DISPLAY,
  LABEL_TAG,
  TARGET_ROLES,
  TARGET_SIZE_AXE_IDS,
  TARGET_SIZE_RULE_ID,
} from '../constants/index';
import type { TTargetSizeOptions } from '../types/index';
import {
  ancestorsOf,
  axeIssue,
  centerDistance,
  centerOf,
  describeNode,
  distanceToBox,
  pageViolations,
} from '../utils/index';
import { targetSizeOptionsSchema } from '../validators/index';

const isTarget = (node: IUINode, includeInlineLinks: boolean): boolean =>
  node.interactive &&
  node.role !== null &&
  TARGET_ROLES.includes(node.role) &&
  !isDisabled(node) &&
  isRendered(node) &&
  (includeInlineLinks || node.styles.display !== INLINE_DISPLAY);

const isUndersized = (node: IUINode, minSize: number): boolean => node.box.w < minSize || node.box.h < minSize;

const hasLabelEquivalent = (node: IUINode, page: IPageSnapshot, byId: ReadonlyMap<string, IUINode>): boolean => {
  if (ancestorsOf(node, byId).some((ancestor) => ancestor.tag === LABEL_TAG)) {
    return true;
  }

  const elementId = node.attrs.id;

  return (
    elementId !== undefined &&
    page.nodes.some((candidate) => candidate.tag === LABEL_TAG && candidate.attrs.for === elementId)
  );
};

const isNested = (node: IUINode, other: IUINode, byId: ReadonlyMap<string, IUINode>): boolean =>
  ancestorsOf(node, byId).includes(other) || ancestorsOf(other, byId).includes(node);

const isSpacedApart = (
  node: IUINode,
  targets: IUINode[],
  options: TTargetSizeOptions,
  byId: ReadonlyMap<string, IUINode>,
): boolean => {
  const radius = options.minSize / 2;
  const center = centerOf(node.box);

  return targets.every((other) => {
    if (other === node || isNested(node, other, byId)) {
      return true;
    }

    if (distanceToBox(center, other.box) < radius) {
      return false;
    }

    return !isUndersized(other, options.minSize) || centerDistance(node.box, other.box) >= options.minSize;
  });
};

export const targetSize = defineRule<TTargetSizeOptions>({
  meta: {
    id: TARGET_SIZE_RULE_ID,
    category: ACCESSIBILITY_CATEGORY,
    description: 'Touch and click targets should be at least 24×24px or spaced well apart.',
    defaultSeverity: 'warning',
    scope: 'page',
    options: targetSizeOptionsSchema,
    fixable: 'suggestion',
    docs: {
      why: 'Small, crowded targets are hard to hit for people with motor impairments and on touch screens (WCAG 2.5.8).',
      bad: '<button style="width:16px;height:16px">×</button><button style="width:16px;height:16px">?</button>',
      good: '<button style="min-width:24px;min-height:24px">×</button>',
    },
  },
  create(ctx) {
    const reportFromAxe = (page: IPageSnapshot): Set<string> => {
      const reported = new Set<string>();

      for (const violation of pageViolations(page, false).filter((candidate) =>
        TARGET_SIZE_AXE_IDS.includes(candidate.id),
      )) {
        for (const node of violation.nodes) {
          const issue = axeIssue(page, violation, node, false);

          for (const nodeId of issue.nodeIds ?? []) {
            reported.add(nodeId);
          }

          ctx.report(issue);
        }
      }

      return reported;
    };

    const reportUndersized = (node: IUINode): void =>
      ctx.report({
        message: `${describeNode(node)} is ${Math.round(node.box.w)}×${Math.round(node.box.h)}px; targets should be at least ${ctx.options.minSize}×${ctx.options.minSize}px or spaced apart`,
        nodeIds: [node.id],
        fix: {
          kind: 'suggestion',
          text: `Give the target min-width and min-height of ${ctx.options.minSize}px, or add spacing around it.`,
        },
        data: { width: node.box.w, height: node.box.h, minSize: ctx.options.minSize },
      });

    return {
      page(page: IPageSnapshot) {
        const alreadyReported = reportFromAxe(page);
        const byId = new Map(page.nodes.map((node) => [node.id, node]));
        const targets = page.nodes.filter((node) => isTarget(node, ctx.options.includeInlineLinks));

        for (const node of targets) {
          if (alreadyReported.has(node.id) || !isUndersized(node, ctx.options.minSize)) {
            continue;
          }

          if (hasLabelEquivalent(node, page, byId) || isSpacedApart(node, targets, ctx.options, byId)) {
            continue;
          }

          reportUndersized(node);
        }
      },
    };
  },
});
