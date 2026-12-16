import type { IPageSnapshot, IUINode } from '@uiaudit/core';
import { defineRule } from '@uiaudit/core';
import { CONTENT_CATEGORY, FIELD_TAGS, LABELLING_ATTRIBUTES, UNLABELLED_INPUT_TYPES } from '../constants/index';
import { isPrimaryPage, quoted } from '../utils/index';

const needsLabel = (node: IUINode): boolean =>
  FIELD_TAGS.has(node.tag) &&
  !UNLABELLED_INPUT_TYPES.has((node.attrs.type ?? '').toLowerCase()) &&
  Boolean(node.attrs.placeholder);

const hasLabellingAttribute = (node: IUINode): boolean =>
  LABELLING_ATTRIBUTES.some((name) => (node.attrs[name] ?? '').trim().length > 0);

const hasLabelFor = (page: IPageSnapshot, node: IUINode): boolean =>
  node.attrs.id !== undefined &&
  page.nodes.some(
    (other) => other.tag === 'label' && other.attrs.for === node.attrs.id && other.text.trim().length > 0,
  );

const isWrappedInLabel = (page: IPageSnapshot, node: IUINode): boolean => {
  const byId = new Map(page.nodes.map((candidate) => [candidate.id, candidate]));
  let parent = node.parentId ? byId.get(node.parentId) : undefined;

  while (parent) {
    if (parent.tag === 'label') {
      return parent.text.replace(node.attrs.placeholder ?? '', '').trim().length > 0;
    }

    parent = parent.parentId ? byId.get(parent.parentId) : undefined;
  }

  return false;
};

const isLabelled = (page: IPageSnapshot, node: IUINode): boolean =>
  hasLabellingAttribute(node) || hasLabelFor(page, node) || isWrappedInLabel(page, node);

export const placeholderLabel = defineRule({
  meta: {
    id: 'content/placeholder-label',
    category: CONTENT_CATEGORY,
    description: 'Form fields need a real label, not just placeholder text.',
    defaultSeverity: 'warning',
    scope: 'node',
    fixable: 'suggestion',
    docs: {
      why: 'Placeholder text disappears as soon as users type, and many screen readers do not announce it as a label.',
      bad: '<input placeholder="Email">',
      good: '<label for="email">Email</label><input id="email" placeholder="name@example.com">',
    },
  },
  create(ctx) {
    return {
      page(page: IPageSnapshot) {
        if (!isPrimaryPage(ctx.session, page)) {
          return;
        }

        for (const node of page.nodes.filter(needsLabel)) {
          if (isLabelled(page, node)) {
            continue;
          }

          const placeholder = node.attrs.placeholder ?? '';

          ctx.report({
            message: `Placeholder ${quoted(placeholder)} is the only label for this field`,
            nodeIds: [node.id],
            fix: { kind: 'suggestion', text: `Add a visible label, such as <label for="…">${placeholder}</label>.` },
            data: { placeholder },
          });
        }
      },
    };
  },
});
