const isPlainRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const shorthandLimit = (value: unknown): unknown => (typeof value === 'number' ? { words: value } : value);

export const expandLengthShorthand = (value: unknown): unknown => {
  if (!isPlainRecord(value)) {
    return value;
  }

  const { limits, ...roles } = value;
  const explicit = isPlainRecord(limits) ? limits : {};
  const fromRoles = Object.fromEntries(Object.entries(roles).map(([role, limit]) => [role, shorthandLimit(limit)]));

  return { limits: { ...fromRoles, ...explicit } };
};
