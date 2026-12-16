import type { IUINode } from '@uiaudit/core';
import { defineRule, isDisabled, isRendered } from '@uiaudit/core';
import { COMMUNICATIONAL_CATEGORY, MISSING_FOCUS_RULE_ID } from '../constants/index';
import type { TMissingFocusOptions } from '../types/index';
import { describeNode, visibleChangedProperties } from '../utils/index';
import { missingFocusOptionsSchema } from '../validators/index';

const lacksFocusIndicator = (node: IUINode, indicators: readonly string[]): boolean => {
  const focus = node.states?.focus;

  if (!focus || isDisabled(node) || !isRendered(node)) {
    return false;
  }

  return visibleChangedProperties(focus, indicators).length === 0;
};

export const missingFocus = defineRule<TMissingFocusOptions>({
  meta: {
    id: MISSING_FOCUS_RULE_ID,
    category: COMMUNICATIONAL_CATEGORY,
    description: 'Interactive elements should change visibly when they receive keyboard focus.',
    defaultSeverity: 'error',
    scope: 'node',
    options: missingFocusOptionsSchema,
    requires: ['states'],
    fixable: 'suggestion',
    docs: {
      why: 'Keyboard users need to see which element is focused; without a focus style they lose their place.',
      bad: 'button:focus { outline: none; }',
      good: 'button:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }',
    },
  },
  create(ctx) {
    return {
      'node[interactive]'(node: IUINode) {
        if (!lacksFocusIndicator(node, ctx.options.indicators)) {
          return;
        }

        ctx.report({
          message: `${describeNode(node)} shows no visible change when focused`,
          nodeIds: [node.id],
          fix: {
            kind: 'suggestion',
            text: 'Add a :focus-visible style, for example outline: 2px solid currentColor; outline-offset: 2px.',
          },
        });
      },
    };
  },
});
