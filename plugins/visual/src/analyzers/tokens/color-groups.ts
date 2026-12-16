import { COLOR_ALPHA_TOLERANCE } from '../../constants/index';
import type { IColorGroup, IValueUsage } from '../../types/index';
import { deltaE, parseColorKey } from '../../utils/index';

const placeholderUsage = (key: string): IValueUsage<string> => ({ value: key, count: 0, nodeIds: [], pageIds: [] });

const isNear = (first: string, second: string, threshold: number): boolean => {
  const a = parseColorKey(first);
  const b = parseColorKey(second);

  return Math.abs(a.alpha - b.alpha) <= COLOR_ALPHA_TOLERANCE && deltaE(a.hex, b.hex) < threshold;
};

const candidatesInPriorityOrder = (
  usages: readonly IValueUsage<string>[],
  suppliedKeys: readonly string[],
): IValueUsage<string>[] => {
  const supplied = suppliedKeys.map((key) => usages.find((usage) => usage.value === key) ?? placeholderUsage(key));
  const rest = usages.filter((usage) => !suppliedKeys.includes(usage.value));

  return [...supplied, ...rest];
};

export const groupColors = (
  usages: readonly IValueUsage<string>[],
  suppliedKeys: readonly string[],
  threshold: number,
): IColorGroup[] => {
  const groups: IColorGroup[] = [];

  for (const usage of candidatesInPriorityOrder(usages, [...new Set(suppliedKeys)])) {
    const home = groups.find((group) => isNear(group.canonical.value, usage.value, threshold));

    if (home && !suppliedKeys.includes(usage.value)) {
      home.members.push(usage);
    } else {
      groups.push({ canonical: usage, members: [] });
    }
  }

  return groups.filter((group) => group.canonical.count > 0 || group.members.length > 0);
};
