export const groupBy = <T>(items: readonly T[], keyOf: (item: T) => string): Map<string, T[]> => {
  const groups = new Map<string, T[]>();

  for (const item of items) {
    const key = keyOf(item);

    groups.set(key, [...(groups.get(key) ?? []), item]);
  }

  return groups;
};

export const unique = <T>(items: readonly T[]): T[] => [...new Set(items)];
