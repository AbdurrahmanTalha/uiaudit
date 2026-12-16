import type { IUINode } from '@uiaudit/core';
import type { IComponentCluster, IStyledNode, IStyleGroup, TStyleSignature } from '../../types/index';
import { describeSignatureDiff, signatureKey, styleSignatureOf } from './style-signature';

const styled = (node: IUINode): IStyledNode => {
  const signature = styleSignatureOf(node);

  return { node, signature, signatureKey: signatureKey(signature) };
};

const groupBySignature = (items: readonly IStyledNode[]): IStyledNode[][] => {
  const groups = new Map<string, IStyledNode[]>();

  for (const item of items) {
    groups.set(item.signatureKey, [...(groups.get(item.signatureKey) ?? []), item]);
  }

  return [...groups.values()].sort((first, second) => second.length - first.length);
};

const toStyleGroup = (members: IStyledNode[], total: number, canonical: () => TStyleSignature): IStyleGroup => {
  const signature = members[0]!.signature;

  return {
    signature,
    nodes: members.map((member) => member.node),
    share: members.length / total,
    diffFromCanonical: () => describeSignatureDiff(signature, canonical()),
  };
};

export const buildCluster = (key: string, role: string, viewport: string, nodes: IUINode[]): IComponentCluster => {
  const grouped = groupBySignature(nodes.map(styled));
  const canonical = grouped[0]![0]!.signature;
  const groups = grouped.map((members) => toStyleGroup(members, nodes.length, () => canonical));

  return {
    key,
    role,
    viewport,
    nodes,
    canonical,
    groups,
    outliers: (variantShare) => groups.slice(1).filter((group) => group.share < variantShare),
  };
};
