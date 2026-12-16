import { IGNORED_DESTINATION_PREFIXES, INDEX_FILE_PATTERN } from '../constants/index';

export const isFollowableDestination = (destination: string | undefined | null): destination is string =>
  typeof destination === 'string' &&
  destination.length > 0 &&
  !IGNORED_DESTINATION_PREFIXES.some((prefix) => destination.toLowerCase().startsWith(prefix));

export const urlKey = (url: string): string => {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.replace(INDEX_FILE_PATTERN, '/').replace(/\/+$/, '');

    return `${parsed.protocol}//${parsed.host.toLowerCase()}${path || ''}`;
  } catch {
    return url.replace(/[#?].*$/, '').replace(/\/+$/, '');
  }
};

export const fragmentOf = (url: string): string => {
  const hashIndex = url.indexOf('#');

  return hashIndex === -1 ? '' : url.slice(hashIndex + 1);
};

export const isInPageAnchor = (url: string): boolean => fragmentOf(url).length > 0;

export const destinationKey = (url: string): string => {
  const fragment = fragmentOf(url);

  return fragment.length > 0 ? `${urlKey(url)}#${fragment}` : urlKey(url);
};

export const displayPath = (url: string): string => {
  try {
    const parsed = new URL(url);

    return parsed.pathname || '/';
  } catch {
    return url;
  }
};

export const displayDestination = (url: string): string => {
  const fragment = fragmentOf(url);

  return fragment.length > 0 ? `${displayPath(url)}#${fragment}` : displayPath(url);
};
