import type { TRandom } from '../types/index';

export const seededRandom = (seed: number): TRandom => {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;

    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);

    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;

    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
};

export const pickOne = <T>(random: TRandom, items: readonly T[]): T => {
  const item = items[Math.floor(random() * items.length)];

  if (item === undefined) {
    throw new Error('Cannot pick from an empty list');
  }

  return item;
};

export const pickMany = <T>(random: TRandom, items: readonly T[], count: number): T[] => {
  const pool = [...items];
  const picked: T[] = [];

  while (picked.length < count && pool.length > 0) {
    const index = Math.floor(random() * pool.length);

    picked.push(...pool.splice(index, 1));
  }

  return picked;
};
