import { INVISIBLE_STYLE_CHECKS } from '../constants/index.js';
import type { TStyleChanges, TStyleKey } from '../types/index.js';

const isVisibleValue = (property: TStyleKey, value: unknown): boolean => {
  const isInvisible = INVISIBLE_STYLE_CHECKS[property];
  return isInvisible ? !isInvisible(value) : true;
};

export const visibleChangedProperties = (changes: TStyleChanges, properties: readonly string[]): TStyleKey[] =>
  (Object.keys(changes) as TStyleKey[]).filter(
    (property) => properties.includes(property) && isVisibleValue(property, changes[property]),
  );

export const pickStyles = (changes: TStyleChanges, properties: readonly TStyleKey[]): [TStyleKey, unknown][] =>
  properties.filter((property) => property in changes).map((property) => [property, changes[property]]);
