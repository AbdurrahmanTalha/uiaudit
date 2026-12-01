import type { IAuditSession } from '@uiaudit/core';
import { GROUNDED_ID_FIELDS, GROUNDED_ID_LIST_FIELDS } from '../constants/index.js';
import type { IGrounded, IIdLookup } from '../types/index.js';

type TJsonRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is TJsonRecord => value !== null && typeof value === 'object' && !Array.isArray(value);

const idFields: readonly string[] = GROUNDED_ID_FIELDS;
const idListFields: readonly string[] = GROUNDED_ID_LIST_FIELDS;

export const sessionIdLookup = (session: IAuditSession): IIdLookup => ({
  has: (id) => session.text(id) !== undefined || session.node(id) !== undefined,
});

interface IGroundCounter {
  dropped: number;
}

const citesUnknownId = (item: TJsonRecord, lookup: IIdLookup): boolean =>
  idFields.some((field) => typeof item[field] === 'string' && !lookup.has(item[field] as string));

const filterIdList = (ids: unknown[], lookup: IIdLookup, counter: IGroundCounter): unknown[] => {
  const kept = ids.filter((id) => typeof id !== 'string' || lookup.has(id));
  counter.dropped += ids.length - kept.length;
  return kept;
};

const lostAllCitations = (before: TJsonRecord, after: TJsonRecord): boolean => {
  const lists = idListFields.filter((field) => Array.isArray(before[field]) && (before[field] as unknown[]).length > 0);
  return lists.length > 0 && lists.every((field) => (after[field] as unknown[]).length === 0);
};

const groundRecord = (item: TJsonRecord, lookup: IIdLookup, counter: IGroundCounter): TJsonRecord =>
  Object.fromEntries(
    Object.entries(item).map(([key, value]) => [
      key,
      idListFields.includes(key) && Array.isArray(value) ? filterIdList(value, lookup, counter) : groundNode(value, lookup, counter),
    ]),
  );

const groundArray = (items: unknown[], lookup: IIdLookup, counter: IGroundCounter): unknown[] =>
  items.flatMap((item) => {
    if (!isRecord(item)) return [groundNode(item, lookup, counter)];
    if (citesUnknownId(item, lookup)) {
      counter.dropped += 1;
      return [];
    }
    const grounded = groundRecord(item, lookup, counter);
    return lostAllCitations(item, grounded) ? [] : [grounded];
  });

const groundNode = (value: unknown, lookup: IIdLookup, counter: IGroundCounter): unknown => {
  if (Array.isArray(value)) return groundArray(value, lookup, counter);
  if (isRecord(value)) return groundRecord(value, lookup, counter);
  return value;
};

export const groundValue = <T>(value: T, lookup: IIdLookup | null): IGrounded<T> => {
  if (!lookup) return { value, dropped: 0 };
  const counter: IGroundCounter = { dropped: 0 };
  return { value: groundNode(value, lookup, counter) as T, dropped: counter.dropped };
};
