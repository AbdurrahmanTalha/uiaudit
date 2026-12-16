export const appendTo = <T>(groups: Record<string, T[]>, key: string, item: T): void => {
  groups[key] ??= [];
  groups[key].push(item);
};
