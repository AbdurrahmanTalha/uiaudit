import type { IValueSample, IValueUsage } from '../types/index';

const emptyUsage = <T>(value: T): IValueUsage<T> => ({ value, count: 0, nodeIds: [], pageIds: [] });

export const tallyUsages = <T>(samples: readonly IValueSample<T>[]): IValueUsage<T>[] => {
  const byValue = new Map<T, IValueUsage<T>>();
  const seenNodes = new Set<string>();
  const seenPages = new Set<string>();

  for (const sample of samples) {
    const usage = byValue.get(sample.value) ?? emptyUsage(sample.value);

    byValue.set(sample.value, usage);

    const valueKey = JSON.stringify(sample.value);

    if (!seenNodes.has(`${valueKey}|${sample.nodeId}`)) {
      seenNodes.add(`${valueKey}|${sample.nodeId}`);
      usage.nodeIds.push(sample.nodeId);
      usage.count += 1;
    }

    if (!seenPages.has(`${valueKey}|${sample.pageId}`)) {
      seenPages.add(`${valueKey}|${sample.pageId}`);
      usage.pageIds.push(sample.pageId);
    }
  }

  return [...byValue.values()].sort((first, second) => second.count - first.count);
};

export const totalCount = <T>(usages: readonly IValueUsage<T>[]): number =>
  usages.reduce((sum, usage) => sum + usage.count, 0);
