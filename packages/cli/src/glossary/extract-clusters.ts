import type { IIssue } from '@uiaudit/core';
import { QUOTED_TEXT_PATTERN, TERM_VARIANTS_RULE_ID } from '../constants/index';
import type { TGlossaryCluster } from '../types/index';
import { toKebabCase } from '../utils/index';
import { clusterIssueDataSchema } from '../validators/index';

const variantText = (variant: unknown): string | null => {
  if (typeof variant === 'string') {
    return variant;
  }

  if (variant && typeof variant === 'object') {
    const record = variant as Record<string, unknown>;
    const text = record.text ?? record.term;

    return typeof text === 'string' ? text : null;
  }

  return null;
};

const variantsFromData = (variants: unknown): string[] => {
  if (Array.isArray(variants)) {
    return variants.map(variantText).filter((text): text is string => text !== null);
  }

  if (variants && typeof variants === 'object') {
    return Object.keys(variants);
  }

  return [];
};

const quotedTexts = (message: string): string[] =>
  [...message.matchAll(QUOTED_TEXT_PATTERN)].map((match) => match[1] ?? '').filter(Boolean);

const unique = (values: string[]): string[] => [
  ...new Set(values.map((value) => value.trim()).filter((value) => value.length > 0)),
];

const clusterFromIssue = (issue: IIssue): TGlossaryCluster | null => {
  const parsed = clusterIssueDataSchema.safeParse(issue.data ?? {});
  const data = parsed.success ? parsed.data : {};
  const fromData = variantsFromData(data.variants);
  const variants = unique(fromData.length > 0 ? fromData : quotedTexts(issue.message));
  const canonical = data.canonical ?? data.suggested ?? variants[0];

  if (!canonical || variants.length === 0) {
    return null;
  }

  return {
    id: data.clusterId ?? data.cluster ?? toKebabCase(data.concept ?? canonical),
    canonical,
    variants: unique([canonical, ...variants]),
    pages: issue.location.pages,
    message: issue.message,
  };
};

const withUniqueIds = (clusters: TGlossaryCluster[]): TGlossaryCluster[] => {
  const seen = new Map<string, number>();

  return clusters.map((cluster) => {
    const count = (seen.get(cluster.id) ?? 0) + 1;

    seen.set(cluster.id, count);

    return count === 1 ? cluster : { ...cluster, id: `${cluster.id}-${count}` };
  });
};

export const extractClusters = (issues: readonly IIssue[]): TGlossaryCluster[] =>
  withUniqueIds(
    issues
      .filter((issue) => issue.ruleId === TERM_VARIANTS_RULE_ID)
      .map(clusterFromIssue)
      .filter((cluster): cluster is TGlossaryCluster => cluster !== null),
  );
