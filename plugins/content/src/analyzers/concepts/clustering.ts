import { STRONG_EVIDENCE } from '../../constants/index';
import type { IClusterDraft, IClusteringResult, IConceptEvidence, IDistinctGuard } from '../../types/index';
import { UnionFind } from '../../utils/index';

const isStrong = (evidence: IConceptEvidence): boolean => STRONG_EVIDENCE.has(evidence.kind);

const mergeIfAllowed = (sets: UnionFind, guard: IDistinctGuard, evidence: IConceptEvidence): boolean => {
  if (guard.conflicts(sets.members(evidence.a), sets.members(evidence.b))) {
    return false;
  }

  sets.union(evidence.a, evidence.b);

  return true;
};

const evidenceWithin = (norms: readonly string[], evidence: readonly IConceptEvidence[]): IConceptEvidence[] => {
  const members = new Set(norms);

  return evidence.filter((item) => members.has(item.a) && members.has(item.b));
};

const draftOf = (norms: string[], evidence: readonly IConceptEvidence[]): IClusterDraft => ({
  norms: [...norms].sort(),
  evidence: evidenceWithin(norms, evidence),
});

const strongPartsOf = (group: string[], strong: UnionFind, accepted: readonly IConceptEvidence[]): IClusterDraft[] => {
  const roots = new Map<string, string[]>();

  for (const norm of group) {
    const root = strong.find(norm);

    roots.set(root, [...(roots.get(root) ?? []), norm]);
  }

  return [...roots.values()].filter((part) => part.length > 1).map((part) => draftOf(part, accepted));
};

export const clusterVariants = (evidence: readonly IConceptEvidence[], guard: IDistinctGuard): IClusteringResult => {
  const strong = new UnionFind();
  const full = new UnionFind();
  const accepted: IConceptEvidence[] = [];

  for (const item of evidence.filter(isStrong)) {
    if (guard.conflicts(full.members(item.a), full.members(item.b))) {
      continue;
    }

    strong.union(item.a, item.b);
    full.union(item.a, item.b);
    accepted.push(item);
  }

  for (const item of evidence.filter((candidate) => !isStrong(candidate))) {
    if (mergeIfAllowed(full, guard, item)) {
      accepted.push(item);
    }
  }

  const result: IClusteringResult = { confirmed: [], unconfirmed: [] };

  for (const group of full.groups().filter((members) => members.length > 1)) {
    const parts = strongPartsOf(group, strong, accepted);
    const isFullyStrong = parts.length === 1 && parts[0]?.norms.length === group.length;

    if (isFullyStrong && parts[0]) {
      result.confirmed.push(parts[0]);
    } else {
      result.unconfirmed.push({ draft: draftOf(group, accepted), strongParts: parts });
    }
  }

  return result;
};
