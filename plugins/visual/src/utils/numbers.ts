export const roundTo = (value: number, step: number): number => Math.round(value / step) * step;

export const isMultipleOf = (value: number, base: number): boolean => Math.abs(value - roundTo(value, base)) < 0.01;

export const formatPx = (value: number): string => `${Number(value.toFixed(2))}px`;

export const nearestValue = (value: number, candidates: readonly number[]): number | null =>
  candidates.reduce<number | null>(
    (best, candidate) => (best === null || Math.abs(candidate - value) < Math.abs(best - value) ? candidate : best),
    null,
  );

export const modeOf = <T>(values: readonly T[]): T | undefined => {
  const counts = new Map<T, number>();

  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  let best: T | undefined;
  let bestCount = 0;

  for (const [value, count] of counts) {
    if (count > bestCount) {
      best = value;
      bestCount = count;
    }
  }

  return best;
};

export const countOf = <T>(values: readonly T[], target: T): number =>
  values.filter((value) => value === target).length;
