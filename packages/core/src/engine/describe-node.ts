import { ELEMENT_LABEL_ATTRS, ELEMENT_TEXT_LIMIT } from '../constants/index';
import type { IIssueElement, IPageSnapshot, IUINode } from '../types/index';

const ownLabel = (node: IUINode): string =>
  node.text.trim() || ELEMENT_LABEL_ATTRS.map((name) => node.attrs[name]?.trim()).find(Boolean) || '';

const descendantLabel = (node: IUINode, page: IPageSnapshot): string => {
  const unlabelled = new Set([node.id]);
  const labels: string[] = [];

  for (const candidate of page.nodes) {
    if (candidate.parentId === null || !unlabelled.has(candidate.parentId)) {
      continue;
    }

    const label = ownLabel(candidate);

    if (label) {
      labels.push(label);
    } else {
      unlabelled.add(candidate.id);
    }
  }

  return labels.join(' ');
};

const shorten = (text: string): string =>
  text.length > ELEMENT_TEXT_LIMIT ? `${text.slice(0, ELEMENT_TEXT_LIMIT - 1).trimEnd()}…` : text;

const classesOf = (node: IUINode): string[] => (node.attrs.class ?? '').split(/\s+/).filter(Boolean);

export const describeNode = (node: IUINode, page: IPageSnapshot | null): IIssueElement => ({
  tag: node.tag,
  ...(node.attrs.id ? { id: node.attrs.id } : {}),
  classes: classesOf(node),
  text: shorten(ownLabel(node) || (page ? descendantLabel(node, page) : '')),
});
