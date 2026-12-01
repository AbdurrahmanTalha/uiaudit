import type { IValueSample, IValueUsage } from '../types/index.js';

const addSample = <T>(usage: IValueUsage<T>, sample: IValueSample<T>): void => {
  usage.count += 1;
  if (!usage.nodeIds.includes(sample.nodeId)) usage.nodeIds.push(sample.nodeId);
  if (!usage.pageIds.includes(sample.pageId)) usage.pageIds.push(sample.pageId);
};

export const tallyUsages = <T>(samples: readonly IValueSample<T>[]): IValueUsage<T>[] => {
  const byValue = new Map<T, IValueUsage<T>>();
  for (const sample of samples) {
    const usage = byValue.get(sample.value) ?? { value: sample.value, count: 0, nodeIds: [], pageIds: [] };
    addSample(usage, sample);
    byValue.set(sample.value, usage);
  }
  return [...byValue.values()].sort((first, second) => second.count - first.count);
};

export const totalCount = <T>(usages: readonly IValueUsage<T>[]): number =>
  usages.reduce((sum, usage) => sum + usage.count, 0);
