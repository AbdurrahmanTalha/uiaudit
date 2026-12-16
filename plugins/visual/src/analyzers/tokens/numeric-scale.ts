import {
  NEAR_VALUE_DISTANCE,
  SPACING_BASE_CANDIDATES,
  SPACING_BASE_FALLBACK,
  SPACING_BASE_MIN_SHARE,
  SYSTEM_VALUE_MIN_COUNT,
  SYSTEM_VALUE_MIN_SHARE,
} from '../../constants/index';
import type { INearValue, INumericScale, ISpacingScale, IValueUsage, TNumericTokenKind } from '../../types/index';
import { isMultipleOf, nearestValue, totalCount } from '../../utils/index';

const isFrequent = (usage: IValueUsage<number>, total: number): boolean =>
  usage.count >= SYSTEM_VALUE_MIN_COUNT && usage.count / total >= SYSTEM_VALUE_MIN_SHARE;

const systemValues = (usages: readonly IValueUsage<number>[], supplied: readonly number[]): number[] => {
  const total = totalCount(usages);
  const frequent = usages.filter((usage) => isFrequent(usage, total)).map((usage) => usage.value);

  return [...new Set([...supplied, ...frequent])].sort((first, second) => first - second);
};

const countFor = (usages: readonly IValueUsage<number>[], value: number): number =>
  usages.find((usage) => usage.value === value)?.count ?? 0;

const nearValues = (
  usages: readonly IValueUsage<number>[],
  system: readonly number[],
  supplied: readonly number[],
): INearValue[] =>
  usages.flatMap((usage) => {
    if (system.includes(usage.value)) {
      return [];
    }

    const nearest = nearestValue(usage.value, system);

    if (nearest === null || Math.abs(nearest - usage.value) > NEAR_VALUE_DISTANCE) {
      return [];
    }

    const nearestIsEstablished = supplied.includes(nearest) || countFor(usages, nearest) > usage.count;

    return nearestIsEstablished ? [{ value: usage.value, nearest, usage }] : [];
  });

export const buildNumericScale = (
  kind: TNumericTokenKind,
  usages: IValueUsage<number>[],
  supplied: readonly number[],
): INumericScale => {
  const system = systemValues(usages, supplied);

  return { kind, usages, system, near: nearValues(usages, system, supplied) };
};

const multipleShare = (usages: readonly IValueUsage<number>[], base: number): number => {
  const total = totalCount(usages);

  if (total === 0) {
    return 0;
  }

  const onScale = usages
    .filter((usage) => isMultipleOf(usage.value, base))
    .reduce((sum, usage) => sum + usage.count, 0);

  return onScale / total;
};

export const detectSpacingBase = (usages: readonly IValueUsage<number>[]): number =>
  SPACING_BASE_CANDIDATES.find((base) => multipleShare(usages, base) >= SPACING_BASE_MIN_SHARE) ??
  SPACING_BASE_FALLBACK;

export const buildSpacingScale = (usages: IValueUsage<number>[], supplied: readonly number[]): ISpacingScale => ({
  ...buildNumericScale('spacing', usages, supplied),
  base: detectSpacingBase(usages),
});
