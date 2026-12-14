export const runWithConcurrency = async <T>(
  items: readonly T[],
  limit: number,
  worker: (item: T) => Promise<void>,
): Promise<void> => {
  let cursor = 0;

  const takeNext = async (): Promise<void> => {
    while (cursor < items.length) {
      const item = items[cursor++] as T;

      await worker(item);
    }
  };

  const lanes = Array.from({ length: Math.min(limit, items.length) }, takeNext);

  await Promise.all(lanes);
};
