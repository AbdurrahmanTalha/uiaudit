import type { IPageSnapshot, IUINode } from '@uiaudit/core';
import { defineRule } from '@uiaudit/core';
import {
  COMMUNICATIONAL_CATEGORY,
  CURSOR_RULE_ID,
  POINTER_CURSOR,
  POINTER_FRIENDLY_TAGS,
  POINTER_TAGS,
} from '../constants/index';
import type { INodeTree, TCursorOptions } from '../types/index';
import {
  ancestorsOf,
  buildNodeTree,
  descendantsOf,
  describeNode,
  isDisabled,
  isRendered,
  parentOf,
} from '../utils/index';
import { cursorOptionsSchema } from '../validators/index';

const hasPointer = (node: IUINode): boolean => node.styles.cursor === POINTER_CURSOR;

const expectsPointer = (node: IUINode, pointerRoles: readonly string[]): boolean =>
  node.interactive && (POINTER_TAGS.includes(node.tag) || (node.role !== null && pointerRoles.includes(node.role)));

const startsMisleadingPointer = (node: IUINode, tree: INodeTree): boolean => {
  if (node.interactive || !hasPointer(node) || POINTER_FRIENDLY_TAGS.includes(node.tag)) {
    return false;
  }

  const parent = parentOf(node, tree);

  if (parent && hasPointer(parent)) {
    return false;
  }

  if (ancestorsOf(node, tree).some((ancestor) => ancestor.interactive)) {
    return false;
  }

  return !descendantsOf(node, tree).some((descendant) => descendant.interactive);
};

export const cursorAffordance = defineRule<TCursorOptions>({
  meta: {
    id: CURSOR_RULE_ID,
    category: COMMUNICATIONAL_CATEGORY,
    description: 'Clickable elements should show a pointer cursor, and nothing else should.',
    defaultSeverity: 'warning',
    scope: 'page',
    options: cursorOptionsSchema,
    fixable: 'suggestion',
    docs: {
      why: 'The pointer cursor is how mouse users discover what is clickable; a missing or misleading pointer hides or fakes affordance.',
      bad: '<div style="cursor:pointer">Static text</div>',
      good: 'button, [role=button], a[href] { cursor: pointer; }',
    },
  },
  create(ctx) {
    const reportMissing = (node: IUINode): void =>
      ctx.report({
        message: `${describeNode(node)} is clickable but shows a '${node.styles.cursor}' cursor`,
        nodeIds: [node.id],
        fix: { kind: 'suggestion', text: 'Set cursor: pointer on this control.' },
      });

    const reportDisabled = (node: IUINode): void =>
      ctx.report({
        message: `Disabled ${describeNode(node)} shows a pointer cursor`,
        nodeIds: [node.id],
        fix: { kind: 'suggestion', text: 'Use cursor: not-allowed or default for disabled controls.' },
      });

    const reportMisleading = (node: IUINode): void =>
      ctx.report({
        message: `${describeNode(node)} shows a pointer cursor but is not interactive`,
        nodeIds: [node.id],
        fix: { kind: 'suggestion', text: 'Remove cursor: pointer, or make the element a real button or link.' },
      });

    const checkNode = (node: IUINode, tree: INodeTree): void => {
      if (!isRendered(node)) {
        return;
      }

      if (expectsPointer(node, ctx.options.pointerRoles)) {
        if (isDisabled(node) && hasPointer(node)) {
          reportDisabled(node);
        }

        if (!isDisabled(node) && !hasPointer(node)) {
          reportMissing(node);
        }

        return;
      }

      if (ctx.options.checkNonInteractive && startsMisleadingPointer(node, tree)) {
        reportMisleading(node);
      }
    };

    return {
      page(page: IPageSnapshot) {
        const tree = buildNodeTree(page.nodes);

        for (const node of page.nodes) {
          checkNode(node, tree);
        }
      },
    };
  },
});
