import type { TPoolWorker } from '../types/index';

export const runPool = async <T>(items: T[], concurrency: number, worker: TPoolWorker<T>): Promise<void> => {
  let nextIndex = 0;

  const takeNext = async (): Promise<void> => {
    while (nextIndex < items.length) {
      const index = nextIndex++;

      await worker(items[index], index);
    }
  };

  const laneCount = Math.max(1, Math.min(concurrency, items.length));

  await Promise.all(Array.from({ length: laneCount }, takeNext));
};
