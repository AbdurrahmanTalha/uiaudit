import { DTCG_ALIAS_MAX_DEPTH, DTCG_ALIAS_PATTERN, DTCG_TYPE_KEY, DTCG_VALUE_KEY } from '../../constants/index';
import type { IDtcgDimensionObject, IDtcgGroup, IFlatDtcgToken, INamedToken, TTokenKind } from '../../types/index';
import { classifyNamedValue, kindFromNameOnly } from './token-classification';

const isGroup = (value: unknown): value is IDtcgGroup =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const flattenTokens = (group: IDtcgGroup, path: string[], inheritedType: string | undefined): IFlatDtcgToken[] => {
  const type = typeof group[DTCG_TYPE_KEY] === 'string' ? (group[DTCG_TYPE_KEY] as string) : inheritedType;

  if (DTCG_VALUE_KEY in group) {
    return [{ path, type, value: group[DTCG_VALUE_KEY] }];
  }

  return Object.entries(group)
    .filter(([key, child]) => !key.startsWith('$') && isGroup(child))
    .flatMap(([key, child]) => flattenTokens(child as IDtcgGroup, [...path, key], type));
};

const resolveAlias = (value: unknown, byPath: Map<string, unknown>, depth = 0): unknown => {
  if (typeof value !== 'string' || depth > DTCG_ALIAS_MAX_DEPTH) {
    return value;
  }

  const match = DTCG_ALIAS_PATTERN.exec(value.trim());

  if (!match?.[1]) {
    return value;
  }

  return resolveAlias(byPath.get(match[1]), byPath, depth + 1);
};

const isDimensionObject = (value: unknown): value is IDtcgDimensionObject =>
  isGroup(value) && typeof value.value === 'number' && typeof value.unit === 'string';

const valueAsText = (value: unknown): string | null => {
  if (typeof value === 'string') {
    return value;
  }

  if (typeof value === 'number') {
    return `${value}px`;
  }

  if (isDimensionObject(value)) {
    return `${value.value}${value.unit}`;
  }

  if (isGroup(value) && typeof value.hex === 'string') {
    return value.hex;
  }

  if (Array.isArray(value) && value.every((item) => typeof item === 'string')) {
    return value.join(', ');
  }

  return null;
};

const declaredKind = (type: string | undefined, path: string[]): TTokenKind | null | undefined => {
  if (type === 'color') {
    return 'color';
  }

  if (type === 'fontFamily') {
    return 'fontFamily';
  }

  if (type === 'dimension' || type === 'number' || type === 'fontSize') {
    return kindFromNameOnly(path.join('-')) ?? (type === 'fontSize' ? 'fontSize' : 'spacing');
  }

  return type === undefined ? undefined : null;
};

export const cssVariableName = (path: string[]): string => `--${path.join('-')}`;

export const parseDtcgTokens = (document: IDtcgGroup): INamedToken[] => {
  const flat = flattenTokens(document, [], undefined);
  const byPath = new Map(flat.map((token) => [token.path.join('.'), token.value]));

  return flat.flatMap((token) => {
    const text = valueAsText(resolveAlias(token.value, byPath));
    const kind = declaredKind(token.type, token.path);

    if (text === null || kind === null) {
      return [];
    }

    const classified = classifyNamedValue(cssVariableName(token.path), text, kind);

    return classified ? [classified] : [];
  });
};
