export const groupOf = <T>(groups: Record<string, T[]>, key: string): T[] =>
  (Object.hasOwn(groups, key) ? groups[key] : undefined) ?? [];

export const appendTo = <T>(groups: Record<string, T[]>, key: string, item: T): void => {
  const group = groupOf(groups, key);

  if (group.length > 0) {
    group.push(item);
  } else {
    groups[key] = [item];
  }
};
