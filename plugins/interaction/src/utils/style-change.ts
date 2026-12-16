import { NO_STYLE_VALUE } from '../constants/index';
import type { TStyleChanges, TStyleKey } from '../types/index';

const isVisibleValue = (property: TStyleKey, value: unknown): boolean => {
  if (property === 'outline') {
    return value !== NO_STYLE_VALUE && !String(value).startsWith('0px');
  }

  if (property === 'boxShadow') {
    return value !== NO_STYLE_VALUE;
  }

  return property !== 'borderWidth' || value !== 0;
};

export const visibleChangedProperties = (changes: TStyleChanges, properties: readonly string[]): TStyleKey[] =>
  (Object.keys(changes) as TStyleKey[]).filter(
    (property) => properties.includes(property) && isVisibleValue(property, changes[property]),
  );

export const pickStyles = (changes: TStyleChanges, properties: readonly TStyleKey[]): [TStyleKey, unknown][] =>
  properties.filter((property) => property in changes).map((property) => [property, changes[property]]);
