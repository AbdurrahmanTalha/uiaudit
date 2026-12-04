import type { ISuppressionDirective, ISuppressionMark, IUINode } from '@uiaudit/core';
import type { IRawDirective, IRawNode } from '../types/index.js';
import { hashText } from '../utils/index.js';

export const computeNodeIds = (pageId: string, rawNodes: IRawNode[]): string[] =>
  rawNodes.map((node) => hashText(`${pageId}|${node.path}|${node.text}`));

export const buildDirectives = (
  pageId: string,
  rawDirectives: IRawDirective[],
  nodeIds: string[],
): ISuppressionDirective[] =>
  rawDirectives.map((directive) => ({
    id: hashText(`${pageId}|${directive.kind}|${directive.path}|${directive.rules.join(',')}`),
    rules: directive.rules,
    kind: directive.kind,
    reason: directive.reason,
    nodeId: directive.nodeIndex === null ? null : nodeIds[directive.nodeIndex],
    selector: directive.selector,
  }));

const toMark = (directive: ISuppressionDirective): ISuppressionMark => ({
  rules: directive.rules,
  kind: directive.kind,
  reason: directive.reason,
  directiveId: directive.id,
});

const buildNode = (
  pageId: string,
  raw: IRawNode,
  nodeIds: string[],
  directives: ISuppressionDirective[],
): IUINode => {
  const node: IUINode = {
    id: nodeIds[raw.index],
    pageId,
    parentId: raw.parentIndex === null ? null : nodeIds[raw.parentIndex],
    selector: raw.selector,
    path: raw.path,
    tag: raw.tag,
    role: raw.role,
    text: raw.text,
    attrs: raw.attrs,
    box: raw.box,
    styles: raw.styles,
    interactive: raw.interactive,
  };
  if (raw.directiveIndexes.length > 0) node.suppressed = raw.directiveIndexes.map((index) => toMark(directives[index]));
  return node;
};

export const buildNodes = (
  pageId: string,
  rawNodes: IRawNode[],
  nodeIds: string[],
  directives: ISuppressionDirective[],
): IUINode[] => rawNodes.map((raw) => buildNode(pageId, raw, nodeIds, directives));
