import { defineRule, type IPageSnapshot } from '@uiaudit/core';
import { PHYSICAL_CATEGORY, RULE_IDS } from '../constants/index.js';
import { findEdgeMisalignments } from '../layout/index.js';
import type { IEdgeMisalignment, TNearAlignmentOptions } from '../types/index.js';
import { childrenByParent, describeNode, formatPx, isLaidOutBox } from '../utils/index.js';
import { nearAlignmentOptionsSchema } from '../validators/index.js';

const direction = (misalignment: IEdgeMisalignment): string => {
  if (misalignment.edge === 'top') return misalignment.offset > 0 ? 'up' : 'down';
  return misalignment.offset > 0 ? 'left' : 'right';
};

const misalignmentMessage = (misalignment: IEdgeMisalignment): string => {
  const others = misalignment.alignedWith.length;
  const target = others === 1 ? describeNode(misalignment.alignedWith[0]!) : `${others} siblings`;
  return `${describeNode(misalignment.node)}: ${misalignment.edge} edge is ${formatPx(Math.abs(misalignment.offset))} off ${target}`;
};

const misalignmentsOn = (page: IPageSnapshot, options: TNearAlignmentOptions): IEdgeMisalignment[] =>
  [...childrenByParent(page.nodes.filter(isLaidOutBox)).values()]
    .filter((siblings) => siblings.length > 1)
    .flatMap((siblings) => findEdgeMisalignments(siblings, options.min, options.max));

export const nearAlignment = defineRule<TNearAlignmentOptions>({
  meta: {
    id: RULE_IDS.nearAlignment,
    category: PHYSICAL_CATEGORY,
    description: 'Edges that are almost aligned should be exactly aligned.',
    defaultSeverity: 'warning',
    scope: 'page',
    options: nearAlignmentOptionsSchema,
    fixable: 'suggestion',
    docs: {
      why: 'Elements whose edges are 1–3px apart look like a mistake: close enough that the eye expects alignment, far enough to notice it is missing.',
      bad: '<div class="card" style="margin-left: 0">…</div><div class="card" style="margin-left: 2px">…</div>',
      good: '<div class="card">…</div><div class="card">…</div>',
    },
  },
  create(ctx) {
    return {
      page(page) {
        for (const misalignment of misalignmentsOn(page, ctx.options)) {
          ctx.report({
            message: misalignmentMessage(misalignment),
            nodeIds: [misalignment.node.id, ...misalignment.alignedWith.map((node) => node.id)],
            fix: {
              kind: 'suggestion',
              text: `Move the ${misalignment.edge} edge ${formatPx(Math.abs(misalignment.offset))} ${direction(misalignment)} so it lines up with its siblings; check for a stray margin, border or padding.`,
            },
            data: { edge: misalignment.edge, offset: misalignment.offset },
            key: `${misalignment.node.id}:${misalignment.edge}`,
          });
        }
      },
    };
  },
});
