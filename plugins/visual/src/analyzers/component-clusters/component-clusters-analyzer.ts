import { defineAnalyzer, type IAuditSession, type IPageSnapshot, type IUINode } from '@uiaudit/core';
import { COMPONENT_CLUSTERS_ANALYZER_ID } from '../../constants/index';
import type { IComponentCluster, IComponentClusters } from '../../types/index';
import { allSnapshots, hasSize } from '../../utils/index';
import { buildCluster } from './build-cluster';
import { clusterKeyOf, clusterRoleOf } from './cluster-keys';
import { selectPrimaryButtons } from './primary-buttons';

const uniqueById = (nodes: readonly IUINode[], viewport: string, seen: Set<string>): IUINode[] =>
  nodes.filter((node) => {
    const identity = `${viewport}|${node.pageId}|${node.id}`;

    if (seen.has(identity)) {
      return false;
    }

    seen.add(identity);

    return true;
  });

const bucketNodes = (snapshots: readonly IPageSnapshot[]): Map<string, IUINode[]> => {
  const buckets = new Map<string, IUINode[]>();
  const seen = new Set<string>();

  for (const snapshot of snapshots) {
    for (const node of uniqueById(snapshot.nodes.filter(hasSize), snapshot.viewport.name, seen)) {
      const key = clusterKeyOf(node);

      if (key === null) {
        continue;
      }

      const bucketKey = `${snapshot.viewport.name}\u0000${key}`;

      buckets.set(bucketKey, [...(buckets.get(bucketKey) ?? []), node]);
    }
  }

  return buckets;
};

const clustersFrom = (buckets: Map<string, IUINode[]>): IComponentCluster[] =>
  [...buckets.entries()].map(([bucketKey, nodes]) => {
    const [viewport = '', key = ''] = bucketKey.split('\u0000');

    return buildCluster(key, clusterRoleOf(nodes[0]!) ?? key, viewport, nodes);
  });

const pageButtons = (session: IAuditSession, pageId: string, viewport?: string): IUINode[] =>
  (session.page(pageId, viewport)?.nodes ?? []).filter((node) => node.role === 'button' && hasSize(node));

export const analyzeComponentClusters = (session: IAuditSession): IComponentClusters => {
  const clusters = clustersFrom(bucketNodes(allSnapshots(session)));

  return {
    all: () => clusters,
    byKey: (key, viewport) =>
      clusters.find((cluster) => cluster.key === key && (viewport === undefined || cluster.viewport === viewport)),
    primaryButtons: (pageId, viewport) => selectPrimaryButtons(pageButtons(session, pageId, viewport)),
  };
};

export const componentClustersAnalyzer = defineAnalyzer<IComponentClusters>({
  id: COMPONENT_CLUSTERS_ANALYZER_ID,
  version: 1,
  run: (session) => analyzeComponentClusters(session),
});
