import { HOME_PAGE_ID } from '../constants/index';

export const hasScheme = (value: string): boolean => /^[a-z][a-z0-9+.-]*:/i.test(value);

export const resolveAgainst = (value: string, base?: string): string => {
  if (hasScheme(value) || !base) {
    return value;
  }

  return new URL(value, base.endsWith('/') ? base : `${base}/`).toString();
};

export const resolveRootRelative = (value: string, base?: string): string => {
  if (hasScheme(value) || !base) {
    return value;
  }

  return new URL(value, base).toString();
};

export const stripHash = (value: string): string => value.split('#')[0];

export const samePath = (left: string, right: string): boolean => {
  const a = new URL(left);
  const b = new URL(right);

  return a.origin === b.origin && trimTrailingSlash(a.pathname) === trimTrailingSlash(b.pathname);
};

const trimTrailingSlash = (pathname: string): string =>
  pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;

export const pageIdFromUrl = (value: string): string => {
  const { pathname, search } = new URL(value);
  const cleanPath = pathname.replace(/\.html?$/i, '').replace(/\/index$/i, '/');

  const slug = `${cleanPath}${search}`
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();

  return slug || HOME_PAGE_ID;
};

export const uniqueIds = (ids: string[]): string[] => {
  const seen = new Map<string, number>();

  return ids.map((id) => {
    const count = seen.get(id) ?? 0;

    seen.set(id, count + 1);

    return count === 0 ? id : `${id}-${count + 1}`;
  });
};
