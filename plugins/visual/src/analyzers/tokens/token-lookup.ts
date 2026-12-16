import type { INamedToken, TTokenKind } from '../../types/index';
import { colorKey, describeColorKey, formatPx, parseColor, parseColorKey } from '../../utils/index';

const normalizedColor = (value: string): string | null => {
  const parsed = value.includes('@') ? parseColorKey(value) : parseColor(value);

  return parsed ? colorKey(parsed) : null;
};

const matches = (token: INamedToken, kind: TTokenKind, value: string | number): boolean => {
  if (token.kind !== kind) {
    return false;
  }

  if (kind === 'color') {
    return token.value === normalizedColor(String(value));
  }

  if (typeof token.value === 'number' && typeof value === 'number') {
    return Math.abs(token.value - value) < 0.01;
  }

  return String(token.value).toLowerCase() === String(value).toLowerCase();
};

export const findTokenName = (
  tokens: readonly INamedToken[],
  kind: TTokenKind,
  value: string | number,
): string | null => tokens.find((token) => matches(token, kind, value))?.name ?? null;

const formatValue = (kind: TTokenKind, value: string | number): string => {
  if (typeof value === 'number') {
    return formatPx(value);
  }

  return kind === 'color' ? describeColorKey(normalizedColor(value) ?? value) : value;
};

export const describeTokenValue = (
  tokens: readonly INamedToken[],
  kind: TTokenKind,
  value: string | number,
): string => {
  const name = findTokenName(tokens, kind, value);
  const formatted = formatValue(kind, value);

  return name ? `${formatted} (${name})` : formatted;
};
