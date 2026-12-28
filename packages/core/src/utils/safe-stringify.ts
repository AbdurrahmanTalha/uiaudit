const serializable = (seen: WeakSet<object>) => (_key: string, value: unknown) => {
  if (typeof value === 'bigint') {
    return String(value);
  }

  if (typeof value !== 'object' || value === null) {
    return value;
  }

  if (seen.has(value)) {
    return '[seen]';
  }

  seen.add(value);

  return value instanceof Map || value instanceof Set ? [...value] : value;
};

export const safeStringify = (value: unknown): string => JSON.stringify(value, serializable(new WeakSet()));
